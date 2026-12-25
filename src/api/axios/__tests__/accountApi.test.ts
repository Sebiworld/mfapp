import { afterEach, describe, expect, it } from "vitest";
import { AxiosAdapter, AxiosError, InternalAxiosRequestConfig } from "axios";
import { axiosInstance } from "../axios";
import { accountApi } from "../accountApi";
import { RENEWAL_TIMEOUT_MS } from "../authApi";

const originalAdapter = axiosInstance.defaults.adapter;

/**
 * Sends a request and returns what axios would put on the wire.
 * @param send Calls the request.
 * @returns The request configuration.
 */
const sent = async (
  send: () => Promise<unknown>
): Promise<InternalAxiosRequestConfig & { _retry?: boolean }> => {
  let seen: InternalAxiosRequestConfig | undefined;
  const adapter: AxiosAdapter = async (config) => {
    seen = config;

    return { data: {}, status: 200, statusText: "", headers: {}, config };
  };
  axiosInstance.defaults.adapter = adapter;
  await send();

  return seen as InternalAxiosRequestConfig; // set by the adapter above
};

describe("accountApi", () => {
  afterEach(() => {
    axiosInstance.defaults.adapter = originalAdapter;
  });

  // The automatic renewal would wait for the turn these requests hold, and neither would end.
  it.each([
    [
      "password-change",
      () => accountApi.changePassword({ current_password: "a", password: "b" }),
    ],
    ["logout-all", () => accountApi.logoutAll()],
    ["delete", () => accountApi.deleteAccount({ password: "a" })],
    [
      "password-reset",
      () => accountApi.resetPassword({ token: "a", password: "b" }),
    ],
  ])("keeps the automatic renewal off %s", async (route, send) => {
    const config = await sent(send);

    expect(config.url).toBe(`/account/${route}`);
    expect(config._retry).toBe(true);
    expect(config.timeout).toBe(RENEWAL_TIMEOUT_MS);
  });

  it("leaves the automatic renewal on for the other account requests", async () => {
    const config = await sent(() =>
      accountApi.changeEmail({ email: "a@example.org", password: "a" })
    );

    expect(config._retry).toBeUndefined();
  });

  // A repeated write gets a wrong answer ("wrong password", "invalid link") when the first one was carried out.
  it.each([
    [
      "registration",
      () =>
        accountApi.register({
          first_name: "a",
          last_name: "b",
          email: "a@example.org",
          privacy_accepted: true,
          website: "",
        }),
    ],
    [
      "registration/resend",
      () => accountApi.resendRegistration({ email: "a@example.org" }),
    ],
    [
      "registration/confirm",
      () => accountApi.confirmRegistration({ token: "a", password: "b" }),
    ],
    ["password-forgot", () => accountApi.requestPasswordReset({ login: "a" })],
    [
      "password-reset",
      () => accountApi.resetPassword({ token: "a", password: "b" }),
    ],
    [
      "profile",
      () =>
        accountApi.updateProfile({
          first_name: "a",
          last_name: "b",
          birthdate: null,
        }),
    ],
    [
      "email-change",
      () => accountApi.changeEmail({ email: "a@example.org", password: "a" }),
    ],
    [
      "email-change/confirm",
      () => accountApi.confirmEmailChange({ token: "a" }),
    ],
    [
      "password-change",
      () => accountApi.changePassword({ current_password: "a", password: "b" }),
    ],
    ["logout-all", () => accountApi.logoutAll()],
    ["delete", () => accountApi.deleteAccount({ password: "a" })],
  ])("does not repeat %s after a network error", async (route, send) => {
    const urls: (string | undefined)[] = [];
    const adapter: AxiosAdapter = async (config) => {
      urls.push(config.url);
      throw new AxiosError("Network Error", AxiosError.ERR_NETWORK, config);
    };
    axiosInstance.defaults.adapter = adapter;

    await expect(send()).rejects.toMatchObject({
      code: AxiosError.ERR_NETWORK,
    });
    expect(urls).toEqual([`/account/${route}`]);
  });
});
