import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AxiosResponse } from "axios";
import { toast } from "react-toastify";
import { MFApi } from "@api/axios/mfApi";

vi.mock("@api/axios/mfApi", () => ({
  MFApi: {
    login: vi.fn(),
    logout: vi.fn(),
    loginAccess: vi.fn(),
    getCurrentUser: vi.fn(),
  },
}));

const resetHook = vi.hoisted(() => ({
  reset: vi.fn(async () => {}),
  reinitialize: vi.fn(async () => {}),
}));

// Loading the app data again is not under test, only that it happens instead of a reload.
vi.mock("../useReset", () => ({
  useReset: () => resetHook,
}));

vi.mock("react-toastify", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    dismiss: vi.fn(),
  },
}));

const t = (key: string, options?: Record<string, unknown>): string =>
  `${key}|${options?.code ?? ""}`;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t }),
}));

const ACCOUNT_A = { id: "7", name: "member-a", hash: "a", isLoggedIn: true };
const ACCOUNT_B = { id: "8", name: "member-b", hash: "b", isLoggedIn: true };

const reload = vi.fn();
const originalLocation = window.location;
const storageDescriptors = {
  localStorage: Object.getOwnPropertyDescriptor(window, "localStorage"),
  sessionStorage: Object.getOwnPropertyDescriptor(window, "sessionStorage"),
};

/**
 * Builds a response the hook reads only `status` and `data` of.
 * @param data Response body.
 * @param status HTTP status.
 * @returns The response.
 */
const answer = (data: unknown, status = 200): AxiosResponse =>
  ({ status, data }) as AxiosResponse; // only the fields the hook reads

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
 * Loads store and hooks as a tab of such a browser does: the storage is blocked before the store module runs.
 * @param blocked `false` loads them with usable storage, as a tab does whose storage gets blocked only later.
 * @returns The fresh store and hook modules.
 */
const loadAppModules = async (blocked = true) => {
  vi.resetModules();
  if (blocked) {
    blockStorages();
  }

  const { useGlobalStore } = await import("@src/store/global.store");
  const { useAuthApi } = await import("../useAuthApi");
  const { useStorageBlockedReset } = await import("../useStorageBlockedReset");
  // The hooks must run with the React copy they were loaded with.
  const { renderHook, render } = await import("@testing-library/react");

  return {
    useGlobalStore,
    useAuthApi,
    useStorageBlockedReset,
    renderHook,
    render,
  };
};

/**
 * Fills the store as a signed-in visit does: tokens, user and data loaded for that account.
 * @param useGlobalStore The store module of the test.
 * @param user The signed-in account.
 */
const signIn = (
  useGlobalStore: Awaited<ReturnType<typeof loadAppModules>>["useGlobalStore"],
  user: typeof ACCOUNT_A
): void => {
  useGlobalStore.setState((state) => {
    state.accessToken = `access-${user.hash}`;
    state.refreshToken = `refresh-${user.hash}`;
    state.user = user;
    state.pages = { "/intern/": { id: 10 } } as unknown as typeof state.pages;
    state.projects = { 5: { id: 5 } } as unknown as typeof state.projects;
    state.roles = { 1: { id: 1 } } as unknown as typeof state.roles;
    state.configurationParams = {
      activate_login: true,
    } as unknown as typeof state.configurationParams;
    return state;
  });
};

/**
 * Tells whether the data loaded for an account are gone.
 * @param useGlobalStore The store module of the test.
 * @returns The data slices that still hold something.
 */
const dataLeft = (
  useGlobalStore: Awaited<ReturnType<typeof loadAppModules>>["useGlobalStore"]
): string[] => {
  const state = useGlobalStore.getState();
  const left: Record<string, boolean> = {
    pages: Object.keys(state.pages).length > 0,
    projects: Object.keys(state.projects).length > 0,
    roles: Object.keys(state.roles).length > 0,
    configuration: state.configurationParams !== undefined,
  };

  return Object.keys(left).filter((name) => left[name]);
};

describe("useAuthApi in a browser that blocks the storage", () => {
  beforeEach(() => {
    reload.mockClear();
    resetHook.reinitialize.mockClear();
    vi.mocked(toast.success).mockClear();
    vi.mocked(toast.error).mockClear();
    vi.mocked(toast.warning).mockClear();
    vi.mocked(toast.dismiss).mockClear();
    vi.spyOn(console, "clear").mockImplementation(() => undefined);
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...originalLocation, reload },
    });
  });

  afterEach(() => {
    vi.mocked(console.clear).mockRestore();
    restoreStorages();
    Object.defineProperty(window, "location", {
      configurable: true,
      value: originalLocation,
    });
  });

  it("keeps the store usable in memory", async () => {
    const { useGlobalStore } = await loadAppModules();

    expect(() =>
      useGlobalStore.setState((state) => {
        state.accessToken = "access-memory";
        return state;
      })
    ).not.toThrow();
    expect(useGlobalStore.getState().accessToken).toBe("access-memory");
  });

  it("logs in without a reload, keeps the tokens and greets at once", async () => {
    const { useGlobalStore, useAuthApi, renderHook } = await loadAppModules();
    vi.mocked(MFApi.login).mockResolvedValue(
      answer({ refresh_token: "refresh-b" })
    );
    vi.mocked(MFApi.loginAccess).mockResolvedValue(
      answer({ access_token: "access-b", refresh_token: "refresh-b2" })
    );
    vi.mocked(MFApi.getCurrentUser).mockResolvedValue(answer(ACCOUNT_B));
    const { result, unmount } = renderHook(() => useAuthApi());

    const loggedIn = await result.current.login("b@example.org", "secret");

    expect(loggedIn).toBe(true);
    expect(reload).not.toHaveBeenCalled();
    expect(useGlobalStore.getState().accessToken).toBe("access-b");
    expect(useGlobalStore.getState().user?.id).toBe(ACCOUNT_B.id);
    expect(resetHook.reinitialize).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith("auth.login-successful|");
    unmount();
  });

  it("logs out without a reload and drops tokens, user, data and notices in memory", async () => {
    const { useGlobalStore, useAuthApi, renderHook } = await loadAppModules();
    signIn(useGlobalStore, ACCOUNT_B);
    const sessionVersion = useGlobalStore.getState().sessionVersion;
    vi.mocked(MFApi.logout).mockResolvedValue(answer({ success: true }));
    const { result, unmount } = renderHook(() => useAuthApi());

    await result.current.logout();

    expect(reload).not.toHaveBeenCalled();
    expect(useGlobalStore.getState().accessToken).toBeUndefined();
    expect(useGlobalStore.getState().refreshToken).toBeUndefined();
    expect(useGlobalStore.getState().user).toBeUndefined();
    expect(dataLeft(useGlobalStore)).toEqual([]);
    expect(useGlobalStore.getState().sessionVersion).toBe(sessionVersion + 1);
    expect(resetHook.reinitialize).toHaveBeenCalledTimes(1);
    // Notices and console of the ended session go before the new notice comes.
    expect(toast.dismiss).toHaveBeenCalledTimes(1);
    expect(console.clear).toHaveBeenCalledTimes(1);
    expect(vi.mocked(toast.dismiss).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(toast.success).mock.invocationCallOrder[0]
    );
    expect(toast.success).toHaveBeenCalledWith("auth.logout-successful|");
    unmount();
  });

  it("drops the data of the previous account without a reload when the backend answers with another one", async () => {
    const { useGlobalStore, useAuthApi, renderHook } = await loadAppModules();
    signIn(useGlobalStore, ACCOUNT_A);
    const sessionVersion = useGlobalStore.getState().sessionVersion;
    vi.mocked(MFApi.getCurrentUser).mockResolvedValue(answer(ACCOUNT_B));
    const { result, unmount } = renderHook(() => useAuthApi());

    const user = await result.current.loadUser();

    expect(user).toEqual(ACCOUNT_B);
    expect(reload).not.toHaveBeenCalled();
    expect(resetHook.reinitialize).toHaveBeenCalledTimes(1);
    expect(dataLeft(useGlobalStore)).toEqual([]);
    expect(useGlobalStore.getState().sessionVersion).toBe(sessionVersion + 1);
    // Tokens and user belong to the new account and stay.
    expect(useGlobalStore.getState().user?.id).toBe(ACCOUNT_B.id);
    expect(useGlobalStore.getState().accessToken).toBe("access-a");
    expect(toast.dismiss).toHaveBeenCalledTimes(1);
    expect(console.clear).toHaveBeenCalledTimes(1);
    unmount();
  });
});

describe("useStorageBlockedReset: storage blocked during the visit", () => {
  beforeEach(() => {
    reload.mockClear();
    resetHook.reinitialize.mockClear();
    vi.mocked(toast.warning).mockClear();
    vi.mocked(toast.dismiss).mockClear();
    vi.spyOn(console, "clear").mockImplementation(() => undefined);
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...originalLocation, reload },
    });
  });

  afterEach(() => {
    vi.mocked(console.clear).mockRestore();
    restoreStorages();
    Object.defineProperty(window, "location", {
      configurable: true,
      value: originalLocation,
    });
  });

  it.each([
    { signedIn: true, text: "auth.storage-blocked-text-signed-in|" },
    { signedIn: false, text: "auth.storage-blocked-text|" },
  ])(
    "ends the session in memory with a notice instead of a silent reload (signed in: $signedIn)",
    async ({ signedIn, text }) => {
      const { useGlobalStore, useStorageBlockedReset, renderHook, render } =
        await loadAppModules(false);
      const { unmount } = renderHook(() => useStorageBlockedReset());
      if (signedIn) {
        signIn(useGlobalStore, ACCOUNT_A);
      }

      blockStorages();
      useGlobalStore.setState((state) => {
        state.pages = {
          "/seite/": { id: 11 },
        } as unknown as typeof state.pages;
        return state;
      });
      await vi.waitFor(() => expect(toast.warning).toHaveBeenCalledTimes(1));

      expect(reload).not.toHaveBeenCalled();
      expect(useGlobalStore.getState().accessToken).toBeUndefined();
      expect(useGlobalStore.getState().user).toBeUndefined();
      expect(dataLeft(useGlobalStore)).toEqual([]);
      expect(resetHook.reinitialize).toHaveBeenCalledTimes(1);
      expect(toast.dismiss).toHaveBeenCalledTimes(1);
      expect(console.clear).toHaveBeenCalledTimes(1);
      const notice = render(vi.mocked(toast.warning).mock.calls[0][0] as never);
      expect(notice.container).toHaveTextContent(
        `auth.storage-blocked-heading|${text}`
      );

      // From now on the tab works without storage: further changes neither throw nor reload.
      expect(() =>
        useGlobalStore.setState((state) => {
          state.accessToken = "access-later";
          return state;
        })
      ).not.toThrow();
      expect(reload).not.toHaveBeenCalled();
      unmount();
    }
  );
});
