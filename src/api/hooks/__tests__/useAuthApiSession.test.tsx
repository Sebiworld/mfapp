import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { AxiosResponse } from "axios";
import { toast } from "react-toastify";
import { useAuthApi } from "../useAuthApi";
import { MFApi } from "@api/axios/mfApi";
import { useGlobalStore } from "@src/store/global.store";
import { PageDtoVariant } from "@models/page/page-dto-variant.model";
import { TAB_SESSION_KEY } from "@src/store/tabSession/tabSession";
import { takePendingToast } from "@utils/functions/reloadApp";
import { SPLASH_GREETING_KEY } from "@core/splashScreen/bootSplash";

vi.mock("@api/axios/mfApi", () => ({
  MFApi: {
    login: vi.fn(),
    logout: vi.fn(),
    loginAccess: vi.fn(),
    getCurrentUser: vi.fn(),
    confirmRegistration: vi.fn(),
  },
}));

// The data of the session is dropped by the hook itself; loading it again is not under test.
vi.mock("../useReset", () => ({
  useReset: () => ({ reset: vi.fn(), reinitialize: vi.fn() }),
}));

vi.mock("react-toastify", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const t = (key: string, options?: Record<string, unknown>): string =>
  `${key}|${options?.code ?? ""}`;

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t }),
}));

const MARKER = "zz-marker-of-account-a";
const ACCOUNT_A = { id: "7", name: "member-a", hash: "a", isLoggedIn: true };
const ACCOUNT_B = { id: "8", name: "member-b", hash: "b", isLoggedIn: true };

const reload = vi.fn();
const originalLocation = window.location;

/**
 * Builds a response the hook reads only `status` and `data` of.
 * @param data Response body.
 * @param status HTTP status.
 * @returns The response.
 */
const answer = (data: unknown, status = 200): AxiosResponse =>
  ({ status, data }) as AxiosResponse; // only the fields the hook reads

/** @returns The name the next load greets, if any. */
const greetedName = (): string | undefined =>
  JSON.parse(sessionStorage.getItem(SPLASH_GREETING_KEY) ?? "{}").name;

/**
 * Lets the backend accept a login of the given account.
 * @param account User the backend answers with.
 */
const acceptLogin = (account: object): void => {
  vi.mocked(MFApi.login).mockResolvedValue(
    answer({ refresh_token: "refresh-b" })
  );
  vi.mocked(MFApi.loginAccess).mockResolvedValue(
    answer({ access_token: "access-b", refresh_token: "refresh-b2" })
  );
  vi.mocked(MFApi.getCurrentUser).mockResolvedValue(answer(account));
};

/** Stores a logged-in session of account A with a page only A may see. */
const storeSessionOfAccountA = (): void => {
  useGlobalStore.setState((state) => {
    state.accessToken = "access-a";
    state.refreshToken = "refresh-a";
    state.user = ACCOUNT_A;
    state.pages["/marker/"] = {
      id: 999,
      title: MARKER,
      template: { name: "basic_page" },
    } as unknown as PageDtoVariant; // only the fields the test reads
    return state;
  });
};

describe("useAuthApi: account changes and the other tabs", () => {
  beforeEach(() => {
    reload.mockClear();
    vi.mocked(toast.success).mockClear();
    vi.mocked(toast.error).mockClear();
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...originalLocation, reload },
    });
    useGlobalStore.setState((state) => {
      state.accessToken = undefined;
      state.refreshToken = undefined;
      state.user = undefined;
      state.pages = {};
      return state;
    });
  });

  afterEach(() => {
    Object.defineProperty(window, "location", {
      configurable: true,
      value: originalLocation,
    });
  });

  it("logs out with a new session for all tabs, an empty store and a reload that keeps the notice", async () => {
    storeSessionOfAccountA();
    const sessionBefore = localStorage.getItem(TAB_SESSION_KEY);
    vi.mocked(MFApi.logout).mockResolvedValue(answer({ success: true }));
    const { result } = renderHook(() => useAuthApi());

    await result.current.logout();

    expect(localStorage.getItem(TAB_SESSION_KEY)).toBeTruthy();
    expect(localStorage.getItem(TAB_SESSION_KEY)).not.toBe(sessionBefore);
    expect(reload).toHaveBeenCalledTimes(1);

    const persisted = localStorage.getItem("mfStore") ?? "";
    expect(persisted).not.toContain(MARKER);
    expect(persisted).not.toContain("access-a");
    expect(persisted).not.toContain("member-a");

    // The notice is shown by the reloaded tab, not by this one.
    expect(toast.success).not.toHaveBeenCalled();
    expect(takePendingToast()).toEqual({
      type: "success",
      message: "auth.logout-successful|",
    });
  });

  it("ends the session the same way when the logout request fails", async () => {
    storeSessionOfAccountA();
    vi.mocked(MFApi.logout).mockRejectedValue(new Error("offline"));
    const { result } = renderHook(() => useAuthApi());

    await result.current.logout();

    expect(reload).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("mfStore") ?? "").not.toContain(MARKER);
    expect(takePendingToast()).toEqual({
      type: "error",
      message: "auth.logout-error|unknown",
    });
  });

  it("logs a guest in with a new session for all tabs and a reload that keeps the greeting", async () => {
    const sessionBefore = localStorage.getItem(TAB_SESSION_KEY);
    vi.mocked(MFApi.login).mockResolvedValue(
      answer({ refresh_token: "refresh-b" })
    );
    vi.mocked(MFApi.loginAccess).mockResolvedValue(
      answer({ access_token: "access-b", refresh_token: "refresh-b2" })
    );
    vi.mocked(MFApi.getCurrentUser).mockResolvedValue(answer(ACCOUNT_B));
    const { result } = renderHook(() => useAuthApi());

    const loggedIn = await result.current.login("b@example.org", "secret");

    expect(loggedIn).toBe("ok");
    expect(localStorage.getItem(TAB_SESSION_KEY)).toBeTruthy();
    expect(localStorage.getItem(TAB_SESSION_KEY)).not.toBe(sessionBefore);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("mfStore")).toContain("access-b");
    expect(toast.success).not.toHaveBeenCalled();
    expect(takePendingToast()).toEqual({
      type: "success",
      message: "auth.login-successful|",
    });
  });

  it.each([
    ["the first name", { ...ACCOUNT_B, first_name: "Kim" }, "Kim"],
    ["the user name without one", ACCOUNT_B, "member-b"],
  ])(
    "leaves %s for the splash of the reload",
    async (_label, account, name) => {
      acceptLogin(account);
      const { result } = renderHook(() => useAuthApi());

      await result.current.login("b@example.org", "secret");

      expect(greetedName()).toBe(name);
    }
  );

  it("greets on the reload after a confirmed registration", async () => {
    acceptLogin(ACCOUNT_B);
    vi.mocked(MFApi.confirmRegistration).mockResolvedValue(
      answer({ refresh_token: "refresh-b" })
    );
    const { result } = renderHook(() => useAuthApi());

    await result.current.confirmRegistration("token", "a-long-password", "/");

    expect(reload).toHaveBeenCalledTimes(1);
    expect(greetedName()).toBe("member-b");
  });

  it("leaves nothing to greet after a logout or a renewal", async () => {
    storeSessionOfAccountA();
    vi.mocked(MFApi.logout).mockResolvedValue(answer({ success: true }));
    vi.mocked(MFApi.getCurrentUser).mockResolvedValue(answer(ACCOUNT_B));
    const { result } = renderHook(() => useAuthApi());

    await result.current.loadUser();
    await result.current.logout();

    expect(greetedName()).toBeUndefined();
  });

  it("does not reload when the login fails", async () => {
    vi.mocked(MFApi.login).mockResolvedValue(
      answer({ refresh_token: "refresh-b" })
    );
    vi.mocked(MFApi.loginAccess).mockRejectedValue(new Error("rejected"));
    const { result } = renderHook(() => useAuthApi());

    const loggedIn = await result.current.login("b@example.org", "secret");

    expect(loggedIn).toBe("failed");
    expect(reload).not.toHaveBeenCalled();
    expect(greetedName()).toBeUndefined();
  });

  it("switches to another account with a new session and a reload of this tab", async () => {
    storeSessionOfAccountA();
    const sessionBefore = localStorage.getItem(TAB_SESSION_KEY);
    vi.mocked(MFApi.getCurrentUser).mockResolvedValue(answer(ACCOUNT_B));
    const { result } = renderHook(() => useAuthApi());

    await result.current.loadUser();

    expect(localStorage.getItem(TAB_SESSION_KEY)).not.toBe(sessionBefore);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("mfStore") ?? "").not.toContain(MARKER);
    expect(useGlobalStore.getState().user?.id).toBe(ACCOUNT_B.id);
  });

  it("keeps the session of all tabs when the renewal gets no answer", async () => {
    storeSessionOfAccountA();
    const sessionBefore = localStorage.getItem(TAB_SESSION_KEY);
    vi.mocked(MFApi.loginAccess).mockRejectedValue(new Error("offline"));
    const { result } = renderHook(() => useAuthApi());

    await result.current.renewAccess();

    expect(localStorage.getItem(TAB_SESSION_KEY)).toBe(sessionBefore);
    expect(reload).not.toHaveBeenCalled();
  });
});
