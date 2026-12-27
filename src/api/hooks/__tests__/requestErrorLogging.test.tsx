import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, screen, waitFor } from "@testing-library/react";
import { AxiosAdapter, AxiosError } from "axios";
import { axiosInstance } from "@api/axios/axios";
import { useAccountApi } from "@api/hooks/useAccountApi";
import { useAuthApi } from "@api/hooks/useAuthApi";
import { usePagesApi } from "@api/hooks/usePagesApi";
import { EmailConfirmPage } from "@pages/account/emailConfirmPage/EmailConfirmPage";
import {
  press,
  renderRoutes,
  storeGuest,
} from "@pages/account/__tests__/accountTestUtils";

vi.mock("@api/hooks/useReset", () => ({
  useReset: () => ({ reset: vi.fn(), reinitialize: vi.fn() }),
}));

const originalAdapter = axiosInstance.defaults.adapter;

/** Refuses every request with the error axios builds, which holds the whole request. */
const refuse: AxiosAdapter = async (config) => {
  throw new AxiosError("Request failed", "ERR_BAD_REQUEST", config, undefined, {
    status: 400,
    statusText: "Bad Request",
    headers: {},
    config,
    // Unparsed, as it comes from the network: axios runs the response transforms on it.
    data: '{"errorcode":"refused"}',
  });
};

/**
 * Everything written to the console, with the errors serialized including their request.
 * @returns The text.
 */
const logged = (): string => JSON.stringify(vi.mocked(console.error).mock.calls);

/**
 * Checks that a failed request was reported by status and code, without any of the secrets it carried.
 * @param secrets Values the request sent.
 */
const expectReportedWithout = (...secrets: string[]): void => {
  for (const secret of secrets) {
    expect(logged()).not.toContain(secret);
    expect(logged()).not.toContain(btoa(secret));
  }

  expect(logged()).toContain('"status":400');
  expect(logged()).toContain('"errorcode":"refused"');
};

describe("console output of failed requests", () => {
  beforeEach(() => {
    storeGuest();
    axiosInstance.defaults.adapter = refuse;
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  afterEach(() => {
    axiosInstance.defaults.adapter = originalAdapter;
    delete axiosInstance.defaults.headers.common.Authorization;
    vi.restoreAllMocks();
  });

  it("holds no password of an account request", async () => {
    const { result } = renderHook(() => useAccountApi());

    await act(() =>
      result.current.changeEmail("new@example.org", "secret-current-pw")
    );

    expectReportedWithout("secret-current-pw");
  });

  it("holds no password of a sign-in", async () => {
    const { result } = renderHook(() => useAuthApi());

    await act(() => result.current.login("someone", "secret-login-pw"));

    expectReportedWithout("secret-login-pw");
  });

  it("holds neither token nor password of a confirmed registration", async () => {
    const { result } = renderHook(() => useAuthApi());

    await act(() =>
      result.current.confirmRegistration("secret-token", "secret-new-pw", "/")
    );

    expectReportedWithout("secret-token", "secret-new-pw");
  });

  it("holds no token of an address confirmation", async () => {
    renderRoutes(
      [{ path: "/confirm", element: <EmailConfirmPage /> }],
      "/confirm?token=secret-mail-token"
    );

    press("Bestätigen");

    await waitFor(() => expect(console.error).toHaveBeenCalled());
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expectReportedWithout("secret-mail-token");
  });

  it("holds no access token of the user request or of a data request", async () => {
    axiosInstance.defaults.headers.common.Authorization =
      "Bearer secret-access-token";
    const auth = renderHook(() => useAuthApi());
    const pages = renderHook(() => usePagesApi());

    await act(() => auth.result.current.loadUser());
    await act(() => pages.result.current.loadPage("/somewhere/"));

    expect(console.error).toHaveBeenCalledTimes(2);
    expectReportedWithout("secret-access-token");
  });

  it("quotes no answer of the sign-in routes that cannot be read", async () => {
    axiosInstance.defaults.adapter = async (config) => ({
      status: 200,
      statusText: "OK",
      headers: {},
      config,
      data: '{"refresh_token": secret-refresh-token}',
    });
    const { result } = renderHook(() => useAuthApi());

    await act(() => result.current.login("someone", "secret-login-pw"));

    const output = JSON.stringify(
      [console.warn, console.error].map((log) =>
        vi.mocked(log).mock.calls.map((call) => call.map(String))
      )
    );
    expect(output).not.toContain("secret-");
  });
});
