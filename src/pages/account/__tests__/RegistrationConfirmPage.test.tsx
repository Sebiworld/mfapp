import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { MFApi } from "@api/axios/mfApi";
import { useGlobalStore } from "@src/store/global.store";
import { RegistrationConfirmPage } from "../registrationConfirmPage/RegistrationConfirmPage";
import {
  answer,
  apiError,
  expectPasswordToggle,
  fill,
  mockReload,
  press,
  reload,
  renderRoutes,
  restoreLocation,
  storeGuest,
} from "./accountTestUtils";

vi.mock("@api/axios/mfApi", () => ({
  MFApi: {
    confirmRegistration: vi.fn(),
    resendRegistration: vi.fn(),
    loginAccess: vi.fn(),
    getCurrentUser: vi.fn(),
  },
}));

vi.mock("@api/hooks/useReset", () => ({
  useReset: () => ({ reset: vi.fn(), reinitialize: vi.fn() }),
}));

const ACCOUNT = {
  id: "8",
  name: "anna.muster",
  first_name: "Anna",
  email: "anna@example.org",
  hash: "h",
  isLoggedIn: true,
};

const PATH = "/registrieren/bestaetigen";

const EDGE_SPACES =
  "Das Passwort darf nicht mit einem Leerzeichen beginnen oder enden.";

const ROUTES = [{ path: PATH, element: <RegistrationConfirmPage /> }];

/**
 * Fills the password and sends the form.
 * @param password Password to enter.
 */
const activate = (password: string): void => {
  fill("Neues Passwort", password);
  press("Konto aktivieren");
};

describe("RegistrationConfirmPage", () => {
  beforeEach(() => {
    mockReload();
    storeGuest();
    vi.mocked(MFApi.confirmRegistration).mockReset();
    vi.mocked(MFApi.confirmRegistration).mockResolvedValue(
      answer({ refresh_token: "refresh-1", username: "anna.muster" })
    );
    vi.mocked(MFApi.resendRegistration).mockReset();
    vi.mocked(MFApi.resendRegistration).mockResolvedValue(
      answer({ success: true }, 202)
    );
    vi.mocked(MFApi.loginAccess).mockResolvedValue(
      answer({ access_token: "access-2", refresh_token: "refresh-2" })
    );
    vi.mocked(MFApi.getCurrentUser).mockResolvedValue(answer(ACCOUNT));
  });

  afterEach(restoreLocation);

  it("creates the account, signs in and welcomes by first name", async () => {
    const router = renderRoutes(ROUTES, `${PATH}?token=abc`);

    activate("a-long-password");

    expect(
      await screen.findByRole("heading", { name: "Willkommen, Anna!" })
    ).toBeInTheDocument();
    expect(MFApi.confirmRegistration).toHaveBeenCalledWith({
      token: "abc",
      password: "a-long-password",
    });
    expect(useGlobalStore.getState().refreshToken).toBe("refresh-2");
    expect(reload).toHaveBeenCalledTimes(1);
    // The used token leaves the address.
    await waitFor(() => expect(router.state.location.search).toBe(""));
    expect(
      screen.getByRole("link", { name: "Zu meinem Konto" })
    ).toHaveAttribute("href", "/konto");
    expect(
      screen.getByRole("link", { name: "Zur Startseite" })
    ).toHaveAttribute("href", "/");
  });

  it("welcomes the reloaded tab, which has no token any more", () => {
    useGlobalStore.setState((state) => {
      state.user = ACCOUNT;
      return state;
    });
    renderRoutes(ROUTES, PATH);

    expect(
      screen.getByRole("heading", { name: "Willkommen, Anna!" })
    ).toBeInTheDocument();
  });

  it("names the address of the account it has signed in to", () => {
    useGlobalStore.setState((state) => {
      state.user = ACCOUNT;
      return state;
    });
    renderRoutes(ROUTES, PATH);

    expect(
      screen.getByText("Du bist jetzt als anna@example.org angemeldet.")
    ).toHaveClass("account-text");
  });

  it.each([" leading-password", "trailing-password ", "            "])(
    "refuses the edge spaces of %j before sending",
    async (password) => {
      renderRoutes(ROUTES, `${PATH}?token=abc`);

      activate(password);

      await waitFor(() =>
        expect(
          screen.getByLabelText(/^Neues Passwort/)
        ).toHaveAccessibleDescription(EDGE_SPACES)
      );
      expect(MFApi.confirmRegistration).not.toHaveBeenCalled();
    }
  );

  it("names the edge spaces before the length", async () => {
    renderRoutes(ROUTES, `${PATH}?token=abc`);

    activate(" short");

    await waitFor(() =>
      expect(
        screen.getByLabelText(/^Neues Passwort/)
      ).toHaveAccessibleDescription(EDGE_SPACES)
    );
  });

  it("shows password_edge_spaces of the API at the field", async () => {
    vi.mocked(MFApi.confirmRegistration).mockRejectedValueOnce(
      apiError(400, {
        errorcode: "invalid_parameters",
        fields: { password: "password_edge_spaces" },
      })
    );
    renderRoutes(ROUTES, `${PATH}?token=abc`);

    activate("spaces inside are fine");

    await waitFor(() =>
      expect(
        screen.getByLabelText(/^Neues Passwort/)
      ).toHaveAccessibleDescription(EDGE_SPACES)
    );
    expect(MFApi.confirmRegistration).toHaveBeenCalledWith({
      token: "abc",
      password: "spaces inside are fine",
    });
  });

  it("shows and hides the password", () => {
    renderRoutes(ROUTES, `${PATH}?token=abc`);

    expectPasswordToggle("Neues Passwort");
  });

  it("checks the length before sending", async () => {
    renderRoutes(ROUTES, `${PATH}?token=abc`);

    activate("123456789");

    await waitFor(() =>
      expect(
        screen.getByLabelText(/^Neues Passwort/)
      ).toHaveAccessibleDescription("Mindestens 10 Zeichen.")
    );
    expect(screen.getByLabelText(/^Neues Passwort/)).toBeInvalid();
    expect(MFApi.confirmRegistration).not.toHaveBeenCalled();
  });

  it("shows password_too_short at the field and keeps the token", async () => {
    vi.mocked(MFApi.confirmRegistration).mockRejectedValueOnce(
      apiError(400, {
        errorcode: "invalid_parameters",
        fields: { password: "password_too_short" },
      })
    );
    const router = renderRoutes(ROUTES, `${PATH}?token=abc`);

    activate("a-long-password");

    await waitFor(() =>
      expect(screen.getByLabelText(/^Neues Passwort/)).toBeInvalid()
    );
    expect(router.state.location.search).toBe("?token=abc");

    activate("another-long-password");

    await waitFor(() =>
      expect(MFApi.confirmRegistration).toHaveBeenLastCalledWith({
        token: "abc",
        password: "another-long-password",
      })
    );
    // The sign-in ends before the next test starts.
    await waitFor(() => expect(reload).toHaveBeenCalled());
  });

  it.each([
    [400, { errorcode: "token_invalid" }],
    [404, { error: "Route not found" }],
  ])("offers a new link after %s", async (status, data) => {
    vi.mocked(MFApi.confirmRegistration).mockRejectedValue(
      apiError(status, data)
    );
    renderRoutes(ROUTES, `${PATH}?token=abc`);

    activate("a-long-password");

    expect(
      await screen.findByRole("heading", {
        name: "Link ungültig oder abgelaufen",
      })
    ).toBeInTheDocument();

    fill("E-Mail", "anna@example.org");
    press("Neuen Link anfordern");

    await waitFor(() =>
      expect(MFApi.resendRegistration).toHaveBeenCalledWith({
        email: "anna@example.org",
      })
    );
    expect(await screen.findByRole("status")).toBeInTheDocument();
  });

  it("offers no resend while the switch is off", () => {
    storeGuest(false);
    renderRoutes(ROUTES, PATH);

    expect(
      screen.getByRole("heading", { name: "Link ungültig oder abgelaufen" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Neuen Link anfordern" })
    ).toBeNull();
  });

  it("stays usable with a token while the switch is off", () => {
    storeGuest(false);
    renderRoutes(ROUTES, `${PATH}?token=abc`);

    expect(
      screen.getByRole("button", { name: "Konto aktivieren" })
    ).toBeInTheDocument();
  });
});
