import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { AxiosAdapter, AxiosError, AxiosResponse } from "axios";
import { axiosInstance } from "@api/axios/axios";
import { RegistrationConfirmPage } from "../registrationConfirmPage/RegistrationConfirmPage";
import {
  fill,
  mockReload,
  press,
  renderRoutes,
  restoreLocation,
  storeGuest,
} from "./accountTestUtils";

const PATH = "/registrieren/bestaetigen";

const ROUTES = [{ path: PATH, element: <RegistrationConfirmPage /> }];

const originalAdapter = axiosInstance.defaults.adapter;

describe("account pages on a network error", () => {
  beforeEach(() => {
    mockReload();
    storeGuest();
  });

  afterEach(() => {
    axiosInstance.defaults.adapter = originalAdapter;
    restoreLocation();
  });

  // The answer got lost after the server created the account: a repeated request would find the token used.
  it("reports the failure after one request instead of an invalid link", async () => {
    let requests = 0;
    const adapter: AxiosAdapter = async (config) => {
      requests += 1;

      if (requests === 1) {
        throw new AxiosError("Network Error", AxiosError.ERR_NETWORK, config);
      }

      throw new AxiosError(
        "Request failed",
        AxiosError.ERR_BAD_REQUEST,
        config,
        undefined,
        {
          status: 400,
          data: { errorcode: "token_invalid" },
        } as AxiosResponse // only the fields the app reads
      );
    };
    axiosInstance.defaults.adapter = adapter;
    renderRoutes(ROUTES, `${PATH}?token=abc`);

    fill("Neues Passwort", "a-long-password");
    press("Konto aktivieren");

    expect(
      await screen.findByText(
        "Das hat gerade nicht geklappt. Versuch es bitte noch einmal."
      )
    ).toBeInTheDocument();
    expect(requests).toBe(1);
  });
});
