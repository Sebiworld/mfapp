import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { THEME_ID, ThemeProvider } from "@mui/material/styles";
import { mfTheme } from "@styles/theme/mfTheme";
import "@utils/i18n/i18n";
import { ProjectRoleViewToggle } from "../ProjectRoleViewToggle";

const renderToggle = (search: string) => {
  const router = createMemoryRouter(
    [{ path: "*", element: <ProjectRoleViewToggle /> }],
    { initialEntries: [`/projekte/annie/rollen/${search}`] }
  );

  render(
    <ThemeProvider theme={{ [THEME_ID]: mfTheme }} noSsr defaultMode="light">
      <RouterProvider router={router} />
    </ThemeProvider>
  );

  return router;
};

describe("ProjectRoleViewToggle", () => {
  it("marks Karten without the parameter", () => {
    renderToggle("");

    expect(screen.getByRole("button", { name: "Karten" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: "Liste" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });

  it("marks Karten for an unknown value", () => {
    renderToggle("?ansicht=foo");

    expect(screen.getByRole("button", { name: "Karten" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("marks Liste for ?ansicht=liste", () => {
    renderToggle("?ansicht=liste");

    expect(screen.getByRole("button", { name: "Liste" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("replaces the history entry and keeps the season when switching to the list", async () => {
    const router = renderToggle("?season=2");

    await userEvent.click(screen.getByRole("button", { name: "Liste" }));

    expect(router.state.historyAction).toBe("REPLACE");
    const params = new URLSearchParams(router.state.location.search);
    expect(params.get("ansicht")).toBe("liste");
    expect(params.get("season")).toBe("2");
  });

  it("removes the parameter, keeps the season and replaces the entry when switching back", async () => {
    const router = renderToggle("?ansicht=liste&season=2");

    await userEvent.click(screen.getByRole("button", { name: "Karten" }));

    expect(router.state.historyAction).toBe("REPLACE");
    expect(router.state.location.search).toBe("?season=2");
  });

  it("names both buttons for assistive technology and gives each an icon", () => {
    renderToggle("");

    for (const name of ["Karten", "Liste"]) {
      const button = screen.getByRole("button", { name });
      expect(button).toHaveAttribute("aria-label", name);
      expect(button.querySelector("svg.toggle-icon")).not.toBeNull();
    }
  });
});
