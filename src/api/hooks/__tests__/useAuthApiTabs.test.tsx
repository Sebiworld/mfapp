import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AxiosError,
  AxiosHeaders,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";
import { MFApi } from "@api/axios/mfApi";
import { takePendingToast } from "@utils/functions/reloadApp";

vi.mock("@api/axios/mfApi", () => ({
  MFApi: {
    login: vi.fn(),
    logout: vi.fn(),
    loginAccess: vi.fn(),
    getCurrentUser: vi.fn(),
    confirmRegistration: vi.fn(),
    changePassword: vi.fn(),
    logoutAll: vi.fn(),
  },
}));

// Dropping the session data is what a reset does to the store; loading the app data again is not under test.
vi.mock("../useReset", async () => {
  const { discardSessionData } = await import("@api/session/accountSession");

  return {
    useReset: () => ({
      reset: async (includeAuth?: boolean) => discardSessionData(includeAuth),
      reinitialize: async () => undefined,
    }),
  };
});

vi.mock("react-toastify", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    dismiss: vi.fn(),
  },
}));

const t = (key: string): string => key;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t }),
}));

const SESSION = "session-of-all-tabs";
const ACCOUNT = { id: "7", name: "member", hash: "m", isLoggedIn: true };

const reload = vi.fn();
const originalLocation = window.location;
const storageDescriptors = {
  localStorage: Object.getOwnPropertyDescriptor(window, "localStorage"),
  sessionStorage: Object.getOwnPropertyDescriptor(window, "sessionStorage"),
};

/**
 * Builds a response the hook reads only `status` and `data` of.
 * @param data Response body.
 * @returns The response.
 */
const answer = (data: unknown): AxiosResponse =>
  ({ status: 200, data }) as AxiosResponse; // only the fields the hook reads

/**
 * Builds the error axios throws for an answer of the backend.
 * @param status HTTP status.
 * @param errorcode Error code of the body.
 * @returns The error.
 */
const rejection = (status: number, errorcode: string): AxiosError => {
  const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig;

  return new AxiosError(
    `Request failed with status code ${status}`,
    AxiosError.ERR_BAD_REQUEST,
    config,
    {},
    { status, statusText: "", data: { errorcode }, headers: {}, config }
  );
};

/**
 * Builds the error axios throws when no answer arrives.
 * @returns The error.
 */
const networkError = (): AxiosError =>
  new AxiosError("Network Error", AxiosError.ERR_NETWORK, {
    headers: new AxiosHeaders(),
  } as InternalAxiosRequestConfig);

/** Lets every access to the web storages throw, like a browser that blocks all cookies and site data. */
const blockStorages = (): void => {
  for (const name of ["localStorage", "sessionStorage"]) {
    Object.defineProperty(window, name, {
      configurable: true,
      get() {
        throw new DOMException("The operation is insecure.", "SecurityError");
      },
    });
  }
};

/** Gives the web storages back, before the shared cleanup clears them. */
const restoreStorages = (): void => {
  for (const [name, descriptor] of Object.entries(storageDescriptors)) {
    if (descriptor) {
      Object.defineProperty(window, name, descriptor);
    }
  }
};

/**
 * Minimal Web Locks: callbacks for the same name run one after the other, in the order they were requested. A
 * request whose `signal` aborts before the lock is granted is rejected like the browser does.
 * @param serialize `false` grants every request at once, as when another tab does not take part in the lock.
 * @returns The lock manager.
 */
const createLockManager = (serialize = true): Pick<LockManager, "request"> => {
  const tails = new Map<string, Promise<unknown>>();

  const request = (
    name: string,
    optionsOrCallback: LockOptions | LockGrantedCallback<unknown>,
    maybeCallback?: LockGrantedCallback<unknown>
  ): Promise<unknown> => {
    const callback =
      typeof optionsOrCallback === "function"
        ? optionsOrCallback
        : (maybeCallback as LockGrantedCallback<unknown>);
    const signal =
      typeof optionsOrCallback === "function"
        ? undefined
        : optionsOrCallback.signal;
    const lock = { name, mode: "exclusive" } as Lock;

    if (!serialize) {
      return Promise.resolve().then(() => callback(lock));
    }

    const previous = tails.get(name) ?? Promise.resolve();
    const granted = new Promise<void>((resolve, reject) => {
      signal?.addEventListener(
        "abort",
        () =>
          reject(new DOMException("The request was aborted.", "AbortError")),
        { once: true }
      );
      void previous.then(() => resolve());
    });
    const run = granted.then(() => callback(lock));
    // The next request waits for the holder, not for a request that gave up.
    tails.set(
      name,
      previous.then(() => run).catch(() => undefined)
    );

    return run;
  };

  return { request } as Pick<LockManager, "request">;
};

/**
 * Builds a JWT-shaped token whose payload carries an expiry, as the backend's refresh tokens do.
 * @param id Value that tells tokens apart.
 * @param exp Expiry in seconds.
 * @returns The token.
 */
const jwt = (id: string, exp: number): string => {
  const payload = btoa(JSON.stringify({ jti: id, exp }))
    .replace(/=+$/, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  return `header.${payload}.signature`;
};

/** Stores a signed-in session as every tab of the browser loads it. */
const leaveSignedInStore = (): void => {
  localStorage.setItem("mfSession", SESSION);
  localStorage.setItem(
    "mfStore",
    JSON.stringify({
      state: {
        accessToken: "access-1",
        refreshToken: "refresh-1",
        user: ACCOUNT,
        tabSession: SESSION,
      },
      version: 2,
    })
  );
};

/**
 * Loads store and hooks as one tab of the browser does: every tab has its own memory, all share the storage.
 * @param signInInMemory Signs in without storage, as a login in a browser that blocks it does.
 * @returns Store, hook result and the session module of this tab.
 */
const openTab = async (signInInMemory = false) => {
  vi.resetModules();
  const { useGlobalStore } = await import("@src/store/global.store");
  const tabSession = await import("@src/store/tabSession/tabSession");
  const { useAuthApi } = await import("../useAuthApi");
  // The hook must run with the React copy it was loaded with.
  const { renderHook } = await import("@testing-library/react");

  if (signInInMemory) {
    useGlobalStore.setState({
      accessToken: "access-1",
      refreshToken: "refresh-1",
      user: ACCOUNT,
    });
  }

  const { result, unmount } = renderHook(() => useAuthApi());

  return { useGlobalStore, tabSession, auth: () => result.current, unmount };
};

/**
 * Plays the backend: renews once per refresh token, and rotates it on each renewal, like AppApi does.
 * @param hold Every renewal waits for it before it answers.
 */
const backendRenewsOnce = (hold?: Promise<void>): void => {
  let current = "refresh-1";
  let issued = 1;

  vi.mocked(MFApi.loginAccess).mockImplementation(async (refreshToken) => {
    if (hold) {
      await hold;
    }

    if (refreshToken !== current) {
      throw rejection(400, "refresh_token_expired");
    }

    issued += 1;
    current = `refresh-${issued}`;

    return answer({
      access_token: `access-${issued}`,
      refresh_token: current,
    });
  });
};

/**
 * Reads the tokens of the persisted store.
 * @returns Access and refresh token as stored.
 */
const storedTokens = (): { access?: string; refresh?: string } => {
  const state = JSON.parse(localStorage.getItem("mfStore") ?? "{}").state;

  return { access: state?.accessToken, refresh: state?.refreshToken };
};

describe("useAuthApi: token renewal across the tabs of a browser", () => {
  beforeEach(() => {
    reload.mockClear();
    vi.mocked(MFApi.loginAccess).mockReset();
    vi.mocked(MFApi.logout).mockReset();
    vi.mocked(MFApi.getCurrentUser).mockReset();
    vi.mocked(MFApi.getCurrentUser).mockResolvedValue(answer(ACCOUNT));
    vi.spyOn(console, "clear").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...originalLocation, reload },
    });
  });

  afterEach(() => {
    vi.mocked(console.clear).mockRestore();
    vi.mocked(console.error).mockRestore();
    restoreStorages();
    Reflect.deleteProperty(navigator, "locks");
    Object.defineProperty(window, "location", {
      configurable: true,
      value: originalLocation,
    });
  });

  describe.each([
    { locks: true, title: "with Web Locks" },
    { locks: false, title: "without Web Locks" },
  ])("two tabs renew at the same time ($title)", ({ locks }) => {
    beforeEach(() => {
      if (locks) {
        Object.defineProperty(navigator, "locks", {
          configurable: true,
          value: createLockManager(),
        });
      }
    });

    it("sends one renewal, and both tabs go on with its tokens", async () => {
      leaveSignedInStore();
      let answerRenewal: () => void = () => undefined;
      backendRenewsOnce(
        new Promise((resolve) => {
          answerRenewal = resolve;
        })
      );
      const tabA = await openTab();
      const tabB = await openTab();

      const renewals = Promise.all([
        tabA.auth().renewAccess(),
        tabB.auth().renewAccess(),
      ]);
      await vi.waitFor(() =>
        expect(MFApi.loginAccess).toHaveBeenCalledTimes(1)
      );
      // Room for a second renewal to start, which must not happen.
      await new Promise((resolve) => setTimeout(resolve, 150));
      answerRenewal();
      const results = await renewals;

      expect(MFApi.loginAccess).toHaveBeenCalledTimes(1);
      expect(results).toEqual(["access-2", "access-2"]);
      for (const tab of [tabA, tabB]) {
        expect(tab.useGlobalStore.getState().accessToken).toBe("access-2");
        expect(tab.useGlobalStore.getState().refreshToken).toBe("refresh-2");
        expect(tab.useGlobalStore.getState().user?.id).toBe(ACCOUNT.id);
      }
      expect(storedTokens()).toEqual({
        access: "access-2",
        refresh: "refresh-2",
      });
      expect(localStorage.getItem("mfSession")).toBe(SESSION);
      expect(reload).not.toHaveBeenCalled();
      tabA.unmount();
      tabB.unmount();
    });
  });

  describe("when the backend no longer accepts the refresh token", () => {
    it.each([400, 401])("logs out every tab (status %i)", async (status) => {
      leaveSignedInStore();
      vi.mocked(MFApi.loginAccess).mockRejectedValue(
        rejection(status, "refresh_token_expired")
      );
      const tabA = await openTab();
      const tabB = await openTab();

      await tabA.auth().renewAccess();

      // A new session for all tabs: the other tabs reload and cannot write the old login back.
      expect(localStorage.getItem("mfSession")).not.toBe(SESSION);
      expect(tabA.useGlobalStore.getState().accessToken).toBeUndefined();
      expect(tabA.useGlobalStore.getState().refreshToken).toBeUndefined();
      expect(tabA.useGlobalStore.getState().user).toBeUndefined();
      expect(storedTokens()).toEqual({
        access: undefined,
        refresh: undefined,
      });

      // Any later change of the other tab, which still holds the old login in memory.
      tabB.useGlobalStore.setState({ areCookiesAllowed: true });

      expect(storedTokens()).toEqual({
        access: undefined,
        refresh: undefined,
      });
      expect(reload).toHaveBeenCalledTimes(2);
      // The tab whose renewal was rejected says why after its reload.
      expect(takePendingToast()).toEqual({
        type: "warning",
        message: "auth.session-ended",
      });
      tabA.unmount();
      tabB.unmount();
    });
  });

  describe("when the renewal gets no answer", () => {
    it.each([
      { title: "network error", error: networkError },
      { title: "server error", error: () => rejection(503, "unavailable") },
    ])(
      "keeps the login and renews with the next attempt ($title)",
      async ({ error }) => {
        leaveSignedInStore();
        const tab = await openTab();
        vi.mocked(MFApi.loginAccess).mockRejectedValueOnce(error());

        await tab.auth().renewAccess();

        expect(tab.useGlobalStore.getState().accessToken).toBe("access-1");
        expect(tab.useGlobalStore.getState().refreshToken).toBe("refresh-1");
        expect(tab.useGlobalStore.getState().user?.id).toBe(ACCOUNT.id);
        expect(storedTokens()).toEqual({
          access: "access-1",
          refresh: "refresh-1",
        });
        expect(localStorage.getItem("mfSession")).toBe(SESSION);
        expect(reload).not.toHaveBeenCalled();

        backendRenewsOnce();
        const accessToken = await tab.auth().renewAccess();

        expect(accessToken).toBe("access-2");
        expect(tab.useGlobalStore.getState().refreshToken).toBe("refresh-2");
        tab.unmount();
      }
    );
  });

  describe("a tab that still holds older tokens", () => {
    it("does not write them over the newer tokens of another tab", async () => {
      leaveSignedInStore();
      backendRenewsOnce();
      const tabA = await openTab();
      const tabB = await openTab();

      await tabA.auth().renewAccess();
      // Any later change of the other tab, which loaded the store before the renewal.
      tabB.useGlobalStore.setState({ areCookiesAllowed: true });

      expect(storedTokens()).toEqual({
        access: "access-2",
        refresh: "refresh-2",
      });
      expect(tabB.useGlobalStore.getState().refreshToken).toBe("refresh-2");
      expect(MFApi.loginAccess).toHaveBeenCalledTimes(1);
      tabA.unmount();
      tabB.unmount();
    });

    it("takes the newer tokens over as soon as the browser reports them", async () => {
      leaveSignedInStore();
      backendRenewsOnce();
      const tabA = await openTab();
      const tabB = await openTab();
      const stopSync = tabB.tabSession.installTabSessionSync();

      await tabA.auth().renewAccess();
      // The browser reports every key the other tab changed.
      for (const key of Object.keys(localStorage)) {
        window.dispatchEvent(
          new StorageEvent("storage", {
            key,
            newValue: localStorage.getItem(key),
            storageArea: localStorage,
          })
        );
      }

      expect(tabB.useGlobalStore.getState().accessToken).toBe("access-2");
      expect(tabB.useGlobalStore.getState().refreshToken).toBe("refresh-2");
      expect(reload).not.toHaveBeenCalled();
      stopSync();
      tabA.unmount();
      tabB.unmount();
    });

    it("starts a tab opened later with the newer tokens, even after an older tab wrote the store", async () => {
      leaveSignedInStore();
      backendRenewsOnce();
      const tabA = await openTab();

      await tabA.auth().renewAccess();
      // A tab of older code wrote its whole state with the old tokens after the renewal.
      const stored = JSON.parse(localStorage.getItem("mfStore") ?? "{}");
      stored.state.accessToken = "access-1";
      stored.state.refreshToken = "refresh-1";
      localStorage.setItem("mfStore", JSON.stringify(stored));
      const tabC = await openTab();

      expect(tabC.useGlobalStore.getState().accessToken).toBe("access-2");
      expect(tabC.useGlobalStore.getState().refreshToken).toBe("refresh-2");
      tabA.unmount();
      tabC.unmount();
    });
  });

  describe("a logout while the renewal is on its way", () => {
    it.each([
      { blocked: false, title: "usable storage" },
      { blocked: true, title: "storage blocked" },
    ])("drops the renewed tokens ($title)", async ({ blocked }) => {
      if (blocked) {
        blockStorages();
      } else {
        leaveSignedInStore();
      }

      let answerRenewal: () => void = () => undefined;
      backendRenewsOnce(
        new Promise((resolve) => {
          answerRenewal = resolve;
        })
      );
      vi.mocked(MFApi.logout).mockResolvedValue(answer({ success: true }));
      const tab = await openTab(blocked);

      const renewal = tab.auth().renewAccess();
      await vi.waitFor(() =>
        expect(MFApi.loginAccess).toHaveBeenCalledTimes(1)
      );
      await tab.auth().logout();
      answerRenewal();
      const accessToken = await renewal;

      expect(accessToken).not.toBe("access-2");
      expect(tab.useGlobalStore.getState().accessToken).toBeUndefined();
      expect(tab.useGlobalStore.getState().refreshToken).toBeUndefined();
      expect(tab.useGlobalStore.getState().user).toBeUndefined();
      expect(MFApi.getCurrentUser).not.toHaveBeenCalled();

      if (!blocked) {
        const everything = JSON.stringify({ ...localStorage });
        expect(everything).not.toContain("access-2");
        expect(everything).not.toContain("refresh-2");
      }

      tab.unmount();
    });
  });

  describe("with Web Locks", () => {
    beforeEach(() => {
      Object.defineProperty(navigator, "locks", {
        configurable: true,
        value: createLockManager(),
      });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("drops the renewal of a tab after another tab logged out meanwhile", async () => {
      leaveSignedInStore();
      let answerRenewal: () => void = () => undefined;
      backendRenewsOnce(
        new Promise((resolve) => {
          answerRenewal = resolve;
        })
      );
      vi.mocked(MFApi.logout).mockResolvedValue(answer({ success: true }));
      const tabA = await openTab();
      const tabB = await openTab();

      const renewal = tabB.auth().renewAccess();
      await vi.waitFor(() =>
        expect(MFApi.loginAccess).toHaveBeenCalledTimes(1)
      );
      await tabA.auth().logout();
      expect(reload).toHaveBeenCalledTimes(1);
      answerRenewal();
      const accessToken = await renewal;

      expect(accessToken).not.toBe("access-2");
      expect(tabB.useGlobalStore.getState().accessToken).not.toBe("access-2");
      expect(MFApi.getCurrentUser).not.toHaveBeenCalled();
      const everything = JSON.stringify({ ...localStorage });
      expect(everything).not.toContain("access-2");
      expect(everything).not.toContain("refresh-2");
      // The renewing tab notices the ended session and reloads too.
      expect(reload).toHaveBeenCalledTimes(2);
      tabA.unmount();
      tabB.unmount();
    });

    it("gives up waiting for a tab whose renewal hangs, and keeps the login", async () => {
      leaveSignedInStore();
      let answerRenewal: () => void = () => undefined;
      backendRenewsOnce(
        new Promise((resolve) => {
          answerRenewal = resolve;
        })
      );
      const tabA = await openTab();
      const tabB = await openTab();
      vi.useFakeTimers();

      const hanging = tabA.auth().renewAccess();
      let waited: string | Error | undefined;
      const waiting = tabB
        .auth()
        .renewAccess()
        .then((result) => {
          waited = result;
        });
      await vi.advanceTimersByTimeAsync(29_999);

      expect(waited).toBeUndefined();

      await vi.advanceTimersByTimeAsync(1);
      await waiting;

      expect(waited).toBeInstanceOf(Error);
      expect((waited as Error).name).toBe("RenewalLockTimeoutError");
      expect(MFApi.loginAccess).toHaveBeenCalledTimes(1);
      expect(tabB.useGlobalStore.getState().refreshToken).toBe("refresh-1");
      expect(localStorage.getItem("mfSession")).toBe(SESSION);
      expect(reload).not.toHaveBeenCalled();

      vi.useRealTimers();
      answerRenewal();
      await hanging;
      tabA.unmount();
      tabB.unmount();
    });
  });

  describe("a tab that renewed without waiting for the lock", () => {
    it("lets a tab whose refresh token was then rejected take its tokens over", async () => {
      Object.defineProperty(navigator, "locks", {
        configurable: true,
        value: createLockManager(false),
      });
      leaveSignedInStore();
      let rejectSecond: () => void = () => undefined;
      const secondHold = new Promise<void>((resolve) => {
        rejectSecond = resolve;
      });
      vi.mocked(MFApi.loginAccess)
        .mockResolvedValueOnce(
          answer({ access_token: "access-2", refresh_token: "refresh-2" })
        )
        .mockImplementationOnce(async () => {
          await secondHold;
          throw rejection(400, "refresh_token_expired");
        })
        .mockResolvedValueOnce(
          answer({ access_token: "access-3", refresh_token: "refresh-3" })
        );
      const tabA = await openTab();
      const tabB = await openTab();

      const renewalA = tabA.auth().renewAccess();
      const renewalB = tabB.auth().renewAccess();
      await renewalA;
      rejectSecond();
      const accessToken = await renewalB;

      // One more try with the other tab's token, which the backend accepts.
      expect(MFApi.loginAccess).toHaveBeenCalledTimes(3);
      expect(vi.mocked(MFApi.loginAccess).mock.calls[2][0]).toBe("refresh-2");
      expect(accessToken).toBe("access-3");
      expect(tabB.useGlobalStore.getState().refreshToken).toBe("refresh-3");
      expect(localStorage.getItem("mfSession")).toBe(SESSION);
      expect(reload).not.toHaveBeenCalled();
      tabA.unmount();
      tabB.unmount();
    });
  });

  describe("tokens shared by another account session", () => {
    /** Leaves the tokens of a session that has ended, e.g. a renewal that finished while another tab logged out. */
    const leaveForeignTokens = (): void => {
      localStorage.setItem(
        "mfAuthTokens",
        JSON.stringify({
          session: "session-of-an-ended-login",
          accessToken: "access-foreign",
          refreshToken: "refresh-foreign",
        })
      );
    };

    it("are never taken over, and are removed when a tab loads", async () => {
      leaveSignedInStore();
      leaveForeignTokens();
      backendRenewsOnce();
      const tab = await openTab();

      expect(tab.useGlobalStore.getState().refreshToken).toBe("refresh-1");
      expect(localStorage.getItem("mfAuthTokens")).toBeNull();

      // Left again while the tab runs: neither the report of the browser nor a later write takes them over.
      const stopSync = tab.tabSession.installTabSessionSync();
      leaveForeignTokens();
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "mfAuthTokens",
          newValue: localStorage.getItem("mfAuthTokens"),
          storageArea: localStorage,
        })
      );
      tab.useGlobalStore.setState({ areCookiesAllowed: true });

      expect(tab.useGlobalStore.getState().refreshToken).toBe("refresh-1");
      expect(storedTokens()).toEqual({
        access: "access-1",
        refresh: "refresh-1",
      });

      // The renewal sends the tab's own refresh token.
      const accessToken = await tab.auth().renewAccess();

      expect(MFApi.loginAccess).toHaveBeenCalledWith("refresh-1");
      expect(accessToken).toBe("access-2");
      stopSync();
      tab.unmount();
    });
  });

  describe("a store written by a tab of older app code", () => {
    it("keeps the newer tokens of the store over older shared ones", async () => {
      const older = jwt("refresh-older", 1_000);
      const newer = jwt("refresh-newer", 2_000);
      localStorage.setItem("mfSession", SESSION);
      // A renewal of the current code shared these, then a tab of older code renewed and wrote only the store.
      localStorage.setItem(
        "mfAuthTokens",
        JSON.stringify({
          session: SESSION,
          accessToken: "access-older",
          refreshToken: older,
        })
      );
      localStorage.setItem(
        "mfStore",
        JSON.stringify({
          state: {
            accessToken: "access-newer",
            refreshToken: newer,
            user: ACCOUNT,
            tabSession: SESSION,
          },
          version: 2,
        })
      );
      vi.mocked(MFApi.loginAccess).mockResolvedValue(
        answer({ access_token: "access-next", refresh_token: "refresh-next" })
      );
      const tab = await openTab();

      expect(tab.useGlobalStore.getState().refreshToken).toBe(newer);

      await tab.auth().renewAccess();

      expect(MFApi.loginAccess).toHaveBeenCalledWith(newer);
      expect(tab.useGlobalStore.getState().refreshToken).toBe("refresh-next");
      tab.unmount();
    });
  });

  describe("when the renewal times out", () => {
    /**
     * Builds the error axios throws when the answer took too long.
     * @returns The error.
     */
    const timeout = (): AxiosError =>
      new AxiosError("timeout of 10000ms exceeded", AxiosError.ECONNABORTED, {
        headers: new AxiosHeaders(),
      } as InternalAxiosRequestConfig);

    it("tries once more at once, which the backend answers within its grace period", async () => {
      leaveSignedInStore();
      vi.mocked(MFApi.loginAccess)
        .mockRejectedValueOnce(timeout())
        .mockResolvedValueOnce(
          answer({ access_token: "access-2", refresh_token: "refresh-2" })
        );
      const tab = await openTab();

      const accessToken = await tab.auth().renewAccess();

      expect(MFApi.loginAccess).toHaveBeenCalledTimes(2);
      expect(vi.mocked(MFApi.loginAccess).mock.calls[1][0]).toBe("refresh-1");
      expect(accessToken).toBe("access-2");
      expect(tab.useGlobalStore.getState().refreshToken).toBe("refresh-2");
      expect(reload).not.toHaveBeenCalled();
      tab.unmount();
    });

    it("keeps the login after a second timeout, without trying again", async () => {
      leaveSignedInStore();
      vi.mocked(MFApi.loginAccess).mockRejectedValue(timeout());
      const tab = await openTab();

      const result = await tab.auth().renewAccess();

      expect(MFApi.loginAccess).toHaveBeenCalledTimes(2);
      expect(result).toBeInstanceOf(AxiosError);
      expect(tab.useGlobalStore.getState().refreshToken).toBe("refresh-1");
      expect(localStorage.getItem("mfSession")).toBe(SESSION);
      expect(reload).not.toHaveBeenCalled();
      tab.unmount();
    });

    it("does not try again at once after other errors without an answer", async () => {
      leaveSignedInStore();
      vi.mocked(MFApi.loginAccess).mockRejectedValue(networkError());
      const tab = await openTab();

      await tab.auth().renewAccess();

      expect(MFApi.loginAccess).toHaveBeenCalledTimes(1);
      tab.unmount();
    });
  });

  describe("with refresh tokens the tabs can compare (JWT expiry)", () => {
    /**
     * Leaves a signed-in store and the shared pair as tabs of the current code do.
     * @param own Refresh token in the store.
     * @param shared Refresh token of the shared pair, or none.
     */
    const leaveTokens = (own: string, shared?: string): void => {
      localStorage.setItem("mfSession", SESSION);
      localStorage.setItem(
        "mfStore",
        JSON.stringify({
          state: {
            accessToken: "access-own",
            refreshToken: own,
            user: ACCOUNT,
            tabSession: SESSION,
          },
          version: 2,
        })
      );

      if (shared) {
        localStorage.setItem(
          "mfAuthTokens",
          JSON.stringify({
            session: SESSION,
            accessToken: "access-shared",
            refreshToken: shared,
          })
        );
      }
    };

    it("takes a newer shared pair over: on load, before writing and instead of renewing", async () => {
      const older = jwt("refresh-older", 1_000);
      const newer = jwt("refresh-newer", 2_000);
      leaveTokens(older);
      const tabB = await openTab();
      // Another tab renews now and shares the newer pair.
      localStorage.setItem(
        "mfAuthTokens",
        JSON.stringify({
          session: SESSION,
          accessToken: "access-shared",
          refreshToken: newer,
        })
      );

      tabB.useGlobalStore.setState({ areCookiesAllowed: true });

      expect(tabB.useGlobalStore.getState().refreshToken).toBe(newer);
      expect(storedTokens().refresh).toBe(newer);

      const tabC = await openTab();

      expect(tabC.useGlobalStore.getState().refreshToken).toBe(newer);

      tabB.useGlobalStore.setState({ refreshToken: older });
      const accessToken = await tabB.auth().renewAccess();

      expect(MFApi.loginAccess).not.toHaveBeenCalled();
      expect(accessToken).toBe("access-shared");
      tabB.unmount();
      tabC.unmount();
    });

    it("tries a newer shared pair with an earlier expiry once its own token was rejected", async () => {
      const ownOld = jwt("refresh-own", 2_000);
      const sharedCurrent = jwt("refresh-current", 1_500);
      leaveTokens(ownOld, sharedCurrent);
      vi.mocked(MFApi.loginAccess).mockImplementation(async (token) => {
        if (token !== sharedCurrent) {
          throw rejection(400, "refresh_token_expired");
        }

        return answer({
          access_token: "access-next",
          refresh_token: "refresh-next",
        });
      });
      const tab = await openTab();

      expect(tab.useGlobalStore.getState().refreshToken).toBe(ownOld);

      const accessToken = await tab.auth().renewAccess();

      expect(vi.mocked(MFApi.loginAccess).mock.calls.map(([t]) => t)).toEqual([
        ownOld,
        sharedCurrent,
      ]);
      expect(accessToken).toBe("access-next");
      expect(localStorage.getItem("mfSession")).toBe(SESSION);
      expect(reload).not.toHaveBeenCalled();
      tab.unmount();
    });
  });

  describe("signing in as another account while the old one is renewed", () => {
    const OTHER = { id: "9", name: "newcomer", hash: "n", isLoggedIn: true };
    const OTHER_TOKENS = {
      access_token: "access-b",
      refresh_token: jwt("b", 1000),
    };
    /** A renewal of the old account: issued later, so it expires later than the new account's token. */
    const RENEWED_TOKENS = {
      access_token: "access-a2",
      refresh_token: jwt("a2", 2000),
    };

    const signIns = [
      {
        way: "login",
        signIn: (tab: Awaited<ReturnType<typeof openTab>>) =>
          tab.auth().login("newcomer", "a-long-password"),
      },
      {
        way: "confirmed registration",
        signIn: (tab: Awaited<ReturnType<typeof openTab>>) =>
          tab.auth().confirmRegistration("token", "a-long-password", "/"),
      },
    ];

    beforeEach(() => {
      const issued = answer({ refresh_token: "refresh-b" });
      vi.mocked(MFApi.login).mockResolvedValue(issued);
      vi.mocked(MFApi.confirmRegistration).mockResolvedValue(issued);
    });

    /**
     * Expects the new account in the tab and in the storage.
     * @param tab The tab that signed in.
     */
    const expectOtherAccount = (
      tab: Awaited<ReturnType<typeof openTab>>
    ): void => {
      expect(tab.useGlobalStore.getState().user?.id).toBe(OTHER.id);
      expect(tab.useGlobalStore.getState().accessToken).toBe("access-b");
      expect(tab.useGlobalStore.getState().refreshToken).toBe(
        OTHER_TOKENS.refresh_token
      );
    };

    it.each(signIns)(
      "keeps the new account against newer tokens of another tab ($way)",
      async ({ signIn }) => {
        leaveSignedInStore();
        const tab = await openTab();
        vi.mocked(MFApi.loginAccess).mockResolvedValue(answer(OTHER_TOKENS));
        vi.mocked(MFApi.getCurrentUser).mockImplementation(async () => {
          // The other tab has renewed the old account just now.
          localStorage.setItem(
            "mfAuthTokens",
            JSON.stringify({
              session: SESSION,
              accessToken: RENEWED_TOKENS.access_token,
              refreshToken: RENEWED_TOKENS.refresh_token,
            })
          );
          return answer(OTHER);
        });

        await signIn(tab);

        expectOtherAccount(tab);
        expect(storedTokens()).toEqual({
          access: "access-b",
          refresh: OTHER_TOKENS.refresh_token,
        });
        tab.unmount();
      }
    );

    it.each(
      signIns.flatMap((entry) =>
        [false, true].map((blocked) => ({
          ...entry,
          blocked,
          storage: blocked ? "storage blocked" : "storage usable",
        }))
      )
    )(
      "keeps the new account against a renewal still running in this tab ($way, $storage)",
      async ({ signIn, blocked }) => {
        if (blocked) {
          blockStorages();
        } else {
          leaveSignedInStore();
        }
        const tab = await openTab(blocked);
        let answerRenewal: () => void = () => undefined;
        const held = new Promise<void>((resolve) => {
          answerRenewal = resolve;
        });
        vi.mocked(MFApi.loginAccess).mockImplementation(async (token) => {
          if (token === "refresh-1") {
            await held;
            return answer(RENEWED_TOKENS);
          }
          return answer(OTHER_TOKENS);
        });
        let renewal: Promise<unknown> = Promise.resolve();
        vi.mocked(MFApi.getCurrentUser).mockImplementation(async () => {
          // The answer for the old account arrives while the new one is loaded.
          answerRenewal();
          await renewal;
          return answer(OTHER);
        });

        renewal = tab.auth().renewAccess();
        await vi.waitFor(() =>
          expect(MFApi.loginAccess).toHaveBeenCalledWith("refresh-1")
        );
        await signIn(tab);

        expectOtherAccount(tab);
        tab.unmount();
      }
    );
  });
});

describe("account changes while other tabs are open", () => {
  beforeEach(() => {
    reload.mockClear();
    vi.mocked(MFApi.loginAccess).mockReset();
    vi.mocked(MFApi.changePassword).mockReset();
    vi.mocked(MFApi.logoutAll).mockReset();
    vi.mocked(MFApi.getCurrentUser).mockReset();
    vi.mocked(MFApi.getCurrentUser).mockResolvedValue(answer(ACCOUNT));
    vi.spyOn(console, "clear").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...originalLocation, reload },
    });
  });

  afterEach(() => {
    vi.mocked(console.clear).mockRestore();
    vi.mocked(console.error).mockRestore();
    Reflect.deleteProperty(navigator, "locks");
    Object.defineProperty(window, "location", {
      configurable: true,
      value: originalLocation,
    });
  });

  /**
   * Loads the account hook in the tab opened last.
   * @returns The hook result.
   */
  const openAccount = async () => {
    const { useAccountApi } = await import("../useAccountApi");
    const { renderHook } = await import("@testing-library/react");
    const { result } = renderHook(() => useAccountApi());

    return () => result.current;
  };

  /**
   * Answers a request only when the returned function is called.
   * @param data Response body.
   * @returns The pending request and the function that answers it.
   */
  const held = (data: unknown) => {
    let release: () => void = () => undefined;
    const promise = new Promise<AxiosResponse>((resolve) => {
      release = () => resolve(answer(data));
    });

    return { promise, release };
  };

  describe.each([
    { locks: true, title: "with Web Locks" },
    { locks: false, title: "without Web Locks" },
  ])("$title", ({ locks }) => {
    beforeEach(() => {
      if (locks) {
        Object.defineProperty(navigator, "locks", {
          configurable: true,
          value: createLockManager(),
        });
      }
    });

    it("holds other tabs' renewals during a password change and hands them the new tokens", async () => {
      leaveSignedInStore();
      backendRenewsOnce();
      vi.mocked(MFApi.loginAccess).mockImplementation(async (refreshToken) => {
        if (refreshToken !== "refresh-new") {
          throw rejection(400, "invalid_token");
        }

        return answer({
          access_token: "access-after",
          refresh_token: "refresh-after",
        });
      });
      const change = held({ refresh_token: "refresh-new" });
      vi.mocked(MFApi.changePassword).mockReturnValue(
        change.promise as ReturnType<typeof MFApi.changePassword>
      );
      const tabA = await openTab();
      const accountA = await openAccount();
      const tabB = await openTab();

      const changing = accountA().changePassword("old", "new password 123");
      await vi.waitFor(() => expect(MFApi.changePassword).toHaveBeenCalled());
      // The server has revoked the old tokens; a request of the other tab fails and asks for a renewal.
      const renewal = tabB.auth().renewAccess();
      await new Promise((resolve) => setTimeout(resolve, 150));
      expect(MFApi.loginAccess).not.toHaveBeenCalled();
      change.release();

      expect(await changing).toEqual({ status: "ok" });
      expect(await renewal).toBe("access-after");
      expect(MFApi.loginAccess).toHaveBeenCalledTimes(1);
      for (const tab of [tabA, tabB]) {
        expect(tab.useGlobalStore.getState().accessToken).toBe("access-after");
        expect(tab.useGlobalStore.getState().refreshToken).toBe(
          "refresh-after"
        );
      }
      expect(storedTokens()).toEqual({
        access: "access-after",
        refresh: "refresh-after",
      });
      expect(localStorage.getItem("mfSession")).toBe(SESSION);
      expect(reload).not.toHaveBeenCalled();
    });

    it("lets another tab's waiting renewal end quietly when all devices are signed out", async () => {
      leaveSignedInStore();
      vi.mocked(MFApi.loginAccess).mockRejectedValue(
        rejection(400, "invalid_token")
      );
      const revocation = held({ success: true });
      vi.mocked(MFApi.logoutAll).mockReturnValue(
        revocation.promise as ReturnType<typeof MFApi.logoutAll>
      );
      await openTab();
      const accountA = await openAccount();
      const tabB = await openTab();

      const leaving = accountA().logoutAll();
      await vi.waitFor(() => expect(MFApi.logoutAll).toHaveBeenCalled());
      const renewal = tabB.auth().renewAccess();
      await new Promise((resolve) => setTimeout(resolve, 150));
      revocation.release();
      await leaving;
      await renewal;

      expect(MFApi.loginAccess).not.toHaveBeenCalled();
      expect(localStorage.getItem("mfSession")).not.toBe(SESSION);
      expect(storedTokens()).toEqual({});
      expect(localStorage.getItem("mfAuthTokens")).toBeNull();
      expect(takePendingToast()?.message).toBe("account.sessions.done");
    });
  });
});
