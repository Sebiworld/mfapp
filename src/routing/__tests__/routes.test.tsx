import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { createMemoryRouter, Outlet, RouterProvider } from "react-router";
import { ROUTES } from "../routes";

vi.mock("@src/App", () => ({ App: () => <Outlet /> }));
vi.mock("@core/errorPage/ErrorPage", () => ({ ErrorPage: () => null }));
vi.mock("@pages/page/Page", () => ({
  Page: () => <div data-testid="route">page</div>,
}));
vi.mock("@pages/performancePage/PerformancePage", () => ({
  PerformancePage: () => <div data-testid="route">performance</div>,
}));
vi.mock("@pages/account/accountPage/AccountPage", () => ({
  AccountPage: () => <div data-testid="route">account</div>,
}));
vi.mock("@pages/account/emailConfirmPage/EmailConfirmPage", () => ({
  EmailConfirmPage: () => <div data-testid="route">email</div>,
}));
vi.mock("@pages/games/secretCodePage/SecretCodePage", () => ({
  SecretCodePage: () => null,
}));
vi.mock("@pages/account/loginPage/LoginPage", () => ({
  LoginPage: () => <div data-testid="route">login</div>,
}));
vi.mock("@pages/account/registrationPage/RegistrationPage", () => ({
  RegistrationPage: () => <div data-testid="route">registration</div>,
}));
vi.mock(
  "@pages/account/registrationConfirmPage/RegistrationConfirmPage",
  () => ({
    RegistrationConfirmPage: () => <div data-testid="route">confirm</div>,
  })
);
vi.mock("@pages/account/passwordForgotPage/PasswordForgotPage", () => ({
  PasswordForgotPage: () => <div data-testid="route">forgot</div>,
}));
vi.mock("@pages/account/passwordResetPage/PasswordResetPage", () => ({
  PasswordResetPage: () => <div data-testid="route">reset</div>,
}));

/**
 * Renders the app routes at a path and returns the name of the page component that was chosen.
 * @param path Path to open.
 * @returns `performance` or `page`.
 */
const routeOf = async (path: string): Promise<string | null> => {
  const router = createMemoryRouter(ROUTES, { initialEntries: [path] });

  render(<RouterProvider router={router} />);

  return (await screen.findByTestId("route")).textContent;
};

describe("routes", () => {
  it.each([
    "/projekte/annie/vorstellungen/12525",
    "/andere-projekte/musical-fabrik-in-concert/vorstellungen/12525",
    "/andere-projekte/musical-fabrik-in-concert/vorstellungen/12525/",
    "/andere-projekte/reihe/musical-fabrik-in-concert/vorstellungen/7",
    "/Projekte/annie/Vorstellungen/1",
  ])("opens the performance page at %s", async (path) => {
    expect(await routeOf(path)).toBe("performance");
  });

  it.each([
    ["/anmelden", "login"],
    ["/registrieren", "registration"],
    ["/registrieren/bestaetigen?token=abc", "confirm"],
    ["/passwort-vergessen", "forgot"],
    ["/passwort-zuruecksetzen?token=abc", "reset"],
    ["/konto", "account"],
    ["/konto/email-bestaetigen?token=abc", "email"],
  ])("opens the account page at %s", async (path, name) => {
    expect(await routeOf(path)).toBe(name);
  });

  it("sends the former settings address to the account page", async () => {
    expect(await routeOf("/settings")).toBe("account");
  });

  it.each([
    "/",
    "/projekte/annie/",
    "/projekte/annie/rollen/hauptrollen/annie/",
    "/andere-projekte/musical-fabrik-in-concert/vorstellungen/",
    "/vorstellungen/12525",
  ])("loads the regular page at %s", async (path) => {
    expect(await routeOf(path)).toBe("page");
  });
});
