import { afterEach, describe, expect, it } from "vitest";
import { AxiosAdapter, AxiosError } from "axios";
import { axiosInstance } from "../axios";
import { authApi } from "../authApi";

const originalAdapter = axiosInstance.defaults.adapter;

describe("authApi", () => {
  afterEach(() => {
    axiosInstance.defaults.adapter = originalAdapter;
  });

  // A repeated sign-in would leave a token nobody holds, or count a wrong password twice.
  it("does not repeat the sign-in after a network error", async () => {
    const urls: (string | undefined)[] = [];
    const adapter: AxiosAdapter = async (config) => {
      urls.push(config.url);
      throw new AxiosError("Network Error", AxiosError.ERR_NETWORK, config);
    };
    axiosInstance.defaults.adapter = adapter;

    await expect(
      authApi.login("anna@example.org", "a-long-password")
    ).rejects.toMatchObject({ code: AxiosError.ERR_NETWORK });
    expect(urls).toEqual(["/auth"]);
  });
});
