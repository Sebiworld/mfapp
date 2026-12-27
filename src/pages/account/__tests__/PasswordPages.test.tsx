import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { MFApi } from "@api/axios/mfApi";
import { useGlobalStore } from "@src/store/global.store";
import { takePendingToast } from "@utils/functions/reloadApp";
import { PasswordForgotPage } from "../passwordForgotPage/PasswordForgotPage";
import { PasswordResetPage } from "../passwordResetPage/PasswordResetPage";
import {
  answer,
  apiError,
  fill,
  mockReload,
  press,
  reload,
  renderRoutes,
  restoreLocation,
  storeGuest,
  expectPasswordToggle,
} from "./accountTestUtils";

vi.mock("@api/axios/mfApi", () => ({
  MFApi: {
    requestPasswordReset: vi.fn(),
    resetPassword: vi.fn(),
  },
}));

vi.mock("@api/hooks/useReset", () => ({
  useReset: () => ({ reset: vi.fn(), reinitialize: vi.fn() }),
}));

const RESET_PATH = "/passwort-zuruecksetzen";

const ROUTES = [
  { path: "/passwort-vergessen", element: <PasswordForgotPage /> },
  { path: RESET_PATH, element: <PasswordResetPage /> },
  { path: "/anmelden", element: <div>login page</div> },
];

describe("PasswordForgotPage", () => {
  beforeEach(() => {
    storeGuest();
    vi.mocked(MFApi.requestPasswordReset).mockReset();
  });

  it.each(["anna@example.org", "unknown-name"])(
    "answers %s with the same message",
    async (login) => {
      vi.mocked(MFApi.requestPasswordReset).mockResolvedValue(
        answer({ success: true }, 202)
      );
      renderRoutes(ROUTES, "/passwort-vergessen");

      fill("E-Mail oder Benutzername", login);
      press("Link schicken");

      expect(
        await screen.findByText(
          "Wenn es ein Konto gibt, kommt gleich eine E-Mail."
        )
      ).toBeInTheDocument();
      expect(MFApi.requestPasswordReset).toHaveBeenCalledWith({ login });
    }
  );

  it("asks to wait when too many requests arrived", async () => {
    vi.mocked(MFApi.requestPasswordReset).mockRejectedValue(
      apiError(429, { errorcode: "too_many_requests" })
    );
    renderRoutes(ROUTES, "/passwort-vergessen");

    fill("E-Mail oder Benutzername", "anna");
    press("Link schicken");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Zu viele Anfragen"
    );
  });
});

describe("PasswordResetPage", () => {
  beforeEach(() => {
    mockReload();
    storeGuest();
    vi.mocked(MFApi.resetPassword).mockReset();
    vi.mocked(MFApi.resetPassword).mockResolvedValue(answer({ success: true }));
  });

  afterEach(restoreLocation);

  /** Enters a new password and sends it. */
  const save = (): void => {
    fill("Neues Passwort", "a-long-password");
    press("Passwort speichern");
  };

  it("saves the password and leads to the login page", async () => {
    renderRoutes(ROUTES, `${RESET_PATH}?token=abc`);

    save();

    expect(
      await screen.findByRole("heading", {
        name: "Dein Passwort ist geändert",
      })
    ).toBeInTheDocument();
    expect(MFApi.resetPassword).toHaveBeenCalledWith({
      token: "abc",
      password: "a-long-password",
    });
    expect(screen.getByRole("link", { name: "Zum Anmelden" })).toHaveAttribute(
      "href",
      "/anmelden"
    );
    expect(reload).not.toHaveBeenCalled();
  });

  it("removes the tokens of a signed-in visitor", async () => {
    useGlobalStore.setState((state) => {
      state.accessToken = "access-1";
      state.refreshToken = "refresh-1";
      state.user = { id: "8", name: "anna", isLoggedIn: true };
      return state;
    });
    // As left behind by a token renewal.
    localStorage.setItem(
      "mfAuthTokens",
      JSON.stringify({
        session: "initial",
        accessToken: "access-1",
        refreshToken: "refresh-1",
      })
    );
    const router = renderRoutes(ROUTES, `${RESET_PATH}?token=abc`);

    save();

    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    expect(useGlobalStore.getState().accessToken).toBeUndefined();
    expect(useGlobalStore.getState().refreshToken).toBeUndefined();
    expect(useGlobalStore.getState().user).toBeUndefined();
    expect(localStorage.getItem("mfAuthTokens")).toBeNull();
    expect(takePendingToast()).toEqual({
      type: "success",
      message:
        "Dein Passwort ist geändert. Du wurdest auf allen Geräten abgemeldet – melde dich neu an.",
    });
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/anmelden")
    );
  });

  // Another tab renewing at that moment would send a revoked token and report the session as expired.
  it("keeps other tabs from renewing while a signed-in visitor resets", async () => {
    let isTurn = false;
    const turns: boolean[] = [];
    const request = async (
      _name: string,
      _options: LockOptions,
      task: () => Promise<unknown>
    ): Promise<unknown> => {
      isTurn = true;
      try {
        return await task();
      } finally {
        isTurn = false;
      }
    };
    Object.defineProperty(navigator, "locks", {
      configurable: true,
      value: { request },
    });
    vi.mocked(MFApi.resetPassword).mockImplementation(async () => {
      turns.push(isTurn);

      return answer({ success: true });
    });
    reload.mockImplementation(() => {
      turns.push(isTurn);
    });
    useGlobalStore.setState({
      accessToken: "access-1",
      refreshToken: "refresh-1",
      user: { id: "8", name: "anna", isLoggedIn: true },
    });
    renderRoutes(ROUTES, `${RESET_PATH}?token=abc`);

    save();

    await waitFor(() => expect(reload).toHaveBeenCalled());
    // Both the request and the end of the session happen within the turn.
    expect(turns).toEqual([true, true]);
    reload.mockReset();
    Reflect.deleteProperty(navigator, "locks");
  });

  it("shows and hides the new password", () => {
    renderRoutes(ROUTES, `${RESET_PATH}?token=abc`);

    expectPasswordToggle("Neues Passwort");
  });

  it("shows password errors at the field", async () => {
    vi.mocked(MFApi.resetPassword).mockRejectedValue(
      apiError(400, {
        errorcode: "invalid_parameters",
        fields: { password: "password_too_short" },
      })
    );
    renderRoutes(ROUTES, `${RESET_PATH}?token=abc`);

    save();

    await waitFor(() =>
      expect(screen.getByLabelText(/^Neues Passwort/)).toBeInvalid()
    );
  });

  it.each([`${RESET_PATH}?token=abc`, RESET_PATH])(
    "offers a new link for an unusable one at %s",
    async (path) => {
      vi.mocked(MFApi.resetPassword).mockRejectedValue(
        apiError(400, { errorcode: "token_invalid" })
      );
      renderRoutes(ROUTES, path);

      if (path.includes("token")) {
        save();
      }

      expect(
        await screen.findByRole("heading", {
          name: "Link ungültig oder abgelaufen",
        })
      ).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Neuen Link anfordern" })
      ).toHaveAttribute("href", "/passwort-vergessen");
    }
  );
});
