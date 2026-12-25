import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { THEME_ID, ThemeProvider } from "@mui/material/styles";
import { mfTheme } from "@styles/theme/mfTheme";
import "@utils/i18n/i18n";
import { useGlobalStore } from "@src/store/global.store";
import { Sidemenu } from "../Sidemenu";

/**
 * Renders the open side menu.
 * @param setSidemenuOpen Setter of the open state.
 */
const renderSidemenu = (setSidemenuOpen = vi.fn()): void => {
  render(
    <ThemeProvider theme={{ [THEME_ID]: mfTheme }} noSsr defaultMode="light">
      <MemoryRouter initialEntries={["/projekte/abc"]}>
        <Sidemenu sidemenuOpen setSidemenuOpen={setSidemenuOpen} />
      </MemoryRouter>
    </ThemeProvider>
  );
};

/**
 * Stores the configuration and the visitor.
 * @param isRegistrationActive Registration switch.
 * @param user Signed-in account, if any.
 */
const storeVisitor = (
  isRegistrationActive: boolean,
  user?: { first_name?: string; name: string }
): void => {
  useGlobalStore.setState((state) => {
    state.configurationParams = {
      activate_login: true,
      activate_registration: isRegistrationActive,
    };
    state.user = user && { id: "8", isLoggedIn: true, ...user };
    return state;
  });
};

describe("Sidemenu", () => {
  beforeEach(() => {
    vi.stubGlobal("__VERSION__", "0.0.0");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("names the close button for assistive technology", () => {
    const setSidemenuOpen = vi.fn();
    render(
      <ThemeProvider theme={{ [THEME_ID]: mfTheme }} noSsr defaultMode="light">
        <MemoryRouter>
          <Sidemenu sidemenuOpen setSidemenuOpen={setSidemenuOpen} />
        </MemoryRouter>
      </ThemeProvider>
    );

    const close = screen.getByRole("button", { name: "Menü schließen" });
    fireEvent.click(close);

    expect(setSidemenuOpen).toHaveBeenCalledWith(false);
  });

  it("offers a guest to sign in and, with the switch on, to register", () => {
    storeVisitor(true);
    renderSidemenu();

    expect(
      screen.getByRole("heading", { name: "Du machst mit?" })
    ).toBeInTheDocument();
    expect(screen.getByText("Dann melde dich hier an.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Anmelden" })).toHaveAttribute(
      "href",
      "/anmelden"
    );
    expect(screen.getByRole("link", { name: "Konto anlegen" })).toHaveAttribute(
      "href",
      "/registrieren"
    );
  });

  it("offers no registration while the switch is off", () => {
    storeVisitor(false);
    renderSidemenu();

    expect(screen.getByRole("link", { name: "Anmelden" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Konto anlegen" })).toBeNull();
  });

  describe("greeting of a signed-in account", () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["Date"] });
      // Morning, so the pool of greetings is known.
      vi.setSystemTime(new Date(2030, 0, 1, 9));
    });

    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });

    /**
     * Lets the next greeting be the chosen one.
     * @param rare Value deciding between common and rare greetings (below 0.08 is rare).
     * @param position Value deciding the place in that pool.
     */
    const pickGreeting = (rare: number, position: number): void => {
      vi.spyOn(Math, "random")
        .mockReturnValueOnce(rare)
        .mockReturnValueOnce(position);
    };

    /** @returns The greeting line as the visitor reads it. */
    const greeting = (): string | null | undefined =>
      document.querySelector(".profile-card .greeting")?.textContent;

    it("uses one of the greetings with the first name", () => {
      pickGreeting(0.5, 5.5 / 7);
      storeVisitor(true, { name: "anna.muster", first_name: "Anna" });
      renderSidemenu();

      expect(greeting()).toBe("Hej Anna!");
      expect(screen.getByRole("link", { name: "Mein Konto" })).toHaveAttribute(
        "href",
        "/konto"
      );
      expect(
        screen.getByRole("button", { name: "Abmelden" })
      ).toBeInTheDocument();
      expect(screen.queryByRole("link", { name: "Anmelden" })).toBeNull();
    });

    it("shows the greeting above the menu, without icons, and closes after an action", () => {
      const setSidemenuOpen = vi.fn();
      storeVisitor(true, { name: "anna.muster", first_name: "Anna" });
      renderSidemenu(setSidemenuOpen);

      const card = document.querySelector(".profile-card")!;

      // It scrolls with the menu; no fixed area above it.
      expect(card.parentElement).toHaveClass("sidemenu-content");
      expect(document.querySelector(".sidemenu-subheader")).toBeNull();
      expect(card.querySelector("svg")).toBeNull();

      fireEvent.click(screen.getByRole("link", { name: "Mein Konto" }));

      expect(setSidemenuOpen).toHaveBeenCalledWith(false);
    });

    it("leaves the area above the menu as it was for a guest", () => {
      storeVisitor(true);
      renderSidemenu();

      expect(
        document.querySelector(".sidemenu-subheader")
      ).toBeEmptyDOMElement();
      expect(document.querySelector(".profile-card")).toBeNull();
    });

    it("greets with the user name without a first name", () => {
      pickGreeting(0.01, 0);
      storeVisitor(true, { name: "anna.muster", first_name: "" });
      renderSidemenu();

      expect(greeting()).toBe("Hallöchen anna.muster!");
    });
  });
});
