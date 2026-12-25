import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { MFApi } from "@api/axios/mfApi";
import { LoginPage } from "../loginPage/LoginPage";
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
    login: vi.fn(),
    loginAccess: vi.fn(),
    getCurrentUser: vi.fn(),
  },
}));

vi.mock("@api/hooks/useReset", () => ({
  useReset: () => ({ reset: vi.fn(), reinitialize: vi.fn() }),
}));

const ACCOUNT = { id: "8", name: "anna.muster", hash: "h", isLoggedIn: true };

const ROUTES = [
  { path: "/anmelden", element: <LoginPage /> },
  { path: "*", element: <div data-testid="target">elsewhere</div> },
];

/**
 * Fills the form and sends it.
 * @param login E-mail address or user name.
 */
const signIn = (login: string): void => {
  fill("E-Mail oder Benutzername", login);
  fill("Passwort", "some-password");
  press("Anmelden");
};

describe("LoginPage", () => {
  beforeEach(() => {
    mockReload();
    storeGuest();
    vi.mocked(MFApi.login).mockReset();
    vi.mocked(MFApi.login).mockResolvedValue(
      answer({ refresh_token: "refresh-1" })
    );
    vi.mocked(MFApi.loginAccess).mockResolvedValue(
      answer({ access_token: "access-2", refresh_token: "refresh-2" })
    );
    vi.mocked(MFApi.getCurrentUser).mockResolvedValue(answer(ACCOUNT));
  });

  afterEach(restoreLocation);

  it.each(["anna@example.org", "anna.muster"])(
    "signs in with %s and returns to the previous page",
    async (login) => {
      const router = renderRoutes(ROUTES, "/anmelden", {
        from: "/projekte/abc?x=1#top",
      });

      signIn(login);

      await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
      expect(MFApi.login).toHaveBeenCalledWith(login, "some-password");
      await waitFor(() =>
        expect(router.state.location.pathname).toBe("/projekte/abc")
      );
      expect(router.state.location.search).toBe("?x=1");
    }
  );

  it.each([
    "//evil.example",
    "https://evil.example/x",
    "javascript:alert(1)",
    "/\\evil.example",
    "/registrieren",
    undefined,
  ])("goes home instead of to %s", async (from) => {
    const router = renderRoutes(ROUTES, "/anmelden", { from });

    signIn("anna@example.org");

    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });

  it("says that the credentials are wrong", async () => {
    vi.mocked(MFApi.login).mockRejectedValue(
      apiError(401, { errorcode: "login_not_successful" })
    );
    renderRoutes(ROUTES, "/anmelden");

    signIn("anna@example.org");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Die Anmeldedaten stimmen nicht."
    );
    expect(screen.getByLabelText(/^E-Mail oder Benutzername/)).toHaveValue(
      "anna@example.org"
    );
    expect(reload).not.toHaveBeenCalled();
  });

  it("asks to wait when the logins are throttled", async () => {
    vi.mocked(MFApi.login).mockRejectedValue(
      apiError(429, { errorcode: "too_many_requests" })
    );
    renderRoutes(ROUTES, "/anmelden");

    signIn("anna@example.org");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Zu viele Versuche – warte kurz"
    );
    expect(screen.getByRole("alert")).not.toHaveTextContent("stimmen nicht");
  });

  it("shows and hides the password", () => {
    renderRoutes(ROUTES, "/anmelden");

    expectPasswordToggle("Passwort");
  });

  it("requires both fields", async () => {
    renderRoutes(ROUTES, "/anmelden");

    press("Anmelden");

    expect(await screen.findAllByText("Pflichtfeld")).toHaveLength(2);
    expect(MFApi.login).not.toHaveBeenCalled();
  });

  it("labels both fields and marks them as required", () => {
    renderRoutes(ROUTES, "/anmelden");

    for (const label of ["E-Mail oder Benutzername", "Passwort"]) {
      expect(
        screen.getByLabelText(label, { selector: "input" })
      ).toBeRequired();
    }
    expect(screen.getByText("Schön, dass du dabei bist.")).toBeInTheDocument();
  });

  // Visually beside the label, but it must not sit between the two fields when tabbing.
  it("puts the forgot link behind the password field", () => {
    renderRoutes(ROUTES, "/anmelden");

    const password = screen.getByLabelText("Passwort", { selector: "input" });
    const link = screen.getByRole("link", { name: "Passwort vergessen?" });

    expect(password.compareDocumentPosition(link)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });

  it("links to registration only while the switch is on", () => {
    renderRoutes(ROUTES, "/anmelden");

    expect(screen.getByRole("link", { name: "Konto anlegen" })).toHaveAttribute(
      "href",
      "/registrieren"
    );
    expect(
      screen.getByRole("link", { name: "Passwort vergessen?" })
    ).toHaveAttribute("href", "/passwort-vergessen");
  });

  it("has no registration link while the switch is off", () => {
    storeGuest(false);
    renderRoutes(ROUTES, "/anmelden");

    expect(
      screen.getByRole("link", { name: "Passwort vergessen?" })
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Konto anlegen" })).toBeNull();
    expect(screen.queryByText("Noch kein Konto?")).toBeNull();
  });
});
