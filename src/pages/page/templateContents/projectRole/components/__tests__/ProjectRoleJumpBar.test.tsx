import { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { THEME_ID, ThemeProvider } from "@mui/material/styles";
import { mfTheme } from "@styles/theme/mfTheme";
import "@utils/i18n/i18n";
import { resetMatchMedia, setReducedMotion } from "@src/test/motion";
import { ProjectRoleDto } from "@models/project-role/project-role-dto.model";
import { RoleLayoutNode } from "../../functions/buildRoleLayout";
import { ProjectRoleJumpBar } from "../ProjectRoleJumpBar";

// Whether the bar counts as stuck is measured from the layout, which jsdom does not have.
const stuck = vi.hoisted(() => ({ value: false }));
vi.mock("../../functions/useIsStuck", () => ({
  useIsStuck: () => stuck.value,
}));

// Cast: the bar only reads id and title of a section.
const section = (id: number, title: string): RoleLayoutNode =>
  ({
    role: { id, title } as ProjectRoleDto,
    kind: "cast_columns",
    columns: [],
    portraits: [],
    showRoleInCard: false,
    children: [],
  }) as RoleLayoutNode;

const SECTIONS = [
  section(2, "Annie"),
  section(3, "Cast"),
  section(6, "Orchester"),
];

const renderBar = (
  sections: RoleLayoutNode[],
  search = "",
  actions?: ReactNode
) => {
  const element = (list: RoleLayoutNode[]) => (
    <ThemeProvider theme={{ [THEME_ID]: mfTheme }} noSsr defaultMode="light">
      <RouterProvider
        router={createMemoryRouter(
          [
            {
              path: "*",
              element: <ProjectRoleJumpBar sections={list} actions={actions} />,
            },
          ],
          { initialEntries: [`/projekte/annie/rollen/${search}`] }
        )}
      />
    </ThemeProvider>
  );
  const view = render(element(sections));

  return {
    ...view,
    // A new router is built on every call, so the bar mounts again; enough for what the tests look at.
    rerenderWith: (list: RoleLayoutNode[]) => view.rerender(element(list)),
  };
};

/** Section anchors as the page draws them, with a given top edge in the viewport. */
const addAnchors = (tops: Record<number, number>): HTMLElement[] =>
  Object.entries(tops).map(([id, top]) => {
    const el = document.createElement("div");
    el.id = `role-${id}`;
    el.getBoundingClientRect = () => ({ top, bottom: top + 400 }) as DOMRect;
    el.scrollIntoView = vi.fn();
    document.body.appendChild(el);
    return el;
  });

describe("ProjectRoleJumpBar", () => {
  let anchors: HTMLElement[] = [];

  beforeEach(() => {
    stuck.value = false;
    anchors = addAnchors({ 2: 0, 3: 600, 6: 1200 });
  });

  afterEach(() => {
    anchors.forEach((el) => el.remove());
    resetMatchMedia();
  });

  it("shows given actions in the bar, before the cards/list switch, while it sticks", () => {
    stuck.value = true;
    renderBar(SECTIONS, "", <button data-testid="extra">Spielzeit</button>);

    const extra = screen.getByTestId("extra");
    const toggle = screen.getByTestId("project-role-view-toggle");
    expect(extra.closest(".jumpbar-actions")).toBe(
      toggle.closest(".jumpbar-actions")
    );
    expect(
      extra.compareDocumentPosition(toggle) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it("leaves the given actions out while it rests", () => {
    stuck.value = false;
    renderBar(SECTIONS, "", <button data-testid="extra">Spielzeit</button>);

    expect(screen.queryByTestId("extra")).toBeNull();
    expect(screen.getByTestId("project-role-view-toggle")).toBeInTheDocument();
  });

  it("shows nothing for fewer than two sections", () => {
    const { container } = renderBar([section(2, "Annie")]);

    expect(container.querySelector("nav")).toBeNull();
    expect(screen.queryByTestId("project-role-view-toggle")).toBeNull();
  });

  it("lists the section titles in order", () => {
    renderBar(SECTIONS);

    const links = screen
      .getByRole("navigation", { name: "Abschnitte" })
      .querySelectorAll("a");

    expect(Array.from(links).map((a) => a.textContent)).toEqual([
      "Annie",
      "Cast",
      "Orchester",
    ]);
    expect(Array.from(links).map((a) => a.getAttribute("href"))).toEqual([
      "#role-2",
      "#role-3",
      "#role-6",
    ]);
  });

  it("jumps to the anchor of the tapped section", async () => {
    setReducedMotion(false);
    renderBar(SECTIONS);

    await userEvent.click(screen.getByRole("link", { name: "Cast" }));

    expect(anchors[1].scrollIntoView).toHaveBeenCalledTimes(1);
    expect(anchors[1].scrollIntoView).toHaveBeenCalledWith({
      behavior: "smooth",
      block: "start",
    });
    expect(anchors[0].scrollIntoView).not.toHaveBeenCalled();
  });

  it("jumps without scroll animation when reduced motion is set", async () => {
    setReducedMotion(true);
    renderBar(SECTIONS);

    await userEvent.click(screen.getByRole("link", { name: "Orchester" }));

    expect(anchors[2].scrollIntoView).toHaveBeenCalledWith({
      behavior: "auto",
      block: "start",
    });
  });

  it("holds the toggle between cards and list", () => {
    renderBar(SECTIONS, "?ansicht=liste");

    const bar = screen.getByRole("navigation", { name: "Abschnitte" });

    expect(
      bar.parentElement?.querySelector("[data-testid=project-role-view-toggle]")
    ).not.toBeNull();
    expect(screen.getByRole("button", { name: "Liste" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("marks the first section at the top and the section passed while scrolling", () => {
    renderBar(SECTIONS);

    const current = () =>
      screen
        .getAllByRole("link")
        .filter((a) => a.getAttribute("aria-current") === "location")
        .map((a) => a.textContent);

    expect(current()).toEqual(["Annie"]);

    act(() => {
      // The page scrolled: the second section's top has passed the bar, the third has not.
      anchors[0].getBoundingClientRect = () => ({ top: -700 }) as DOMRect;
      anchors[1].getBoundingClientRect = () => ({ top: -100 }) as DOMRect;
      anchors[2].getBoundingClientRect = () => ({ top: 500 }) as DOMRect;
      fireEvent.scroll(window);
    });

    return vi.waitFor(() => expect(current()).toEqual(["Cast"]));
  });

  it("drops the entry of a section that is gone, e.g. after a season switch emptied it", () => {
    const { rerenderWith } = renderBar(SECTIONS);

    expect(screen.getByRole("link", { name: "Cast" })).toBeInTheDocument();

    rerenderWith([SECTIONS[0], SECTIONS[2]]);

    expect(screen.queryByRole("link", { name: "Cast" })).toBeNull();
    expect(screen.getAllByRole("link").map((a) => a.textContent)).toEqual([
      "Annie",
      "Orchester",
    ]);

    rerenderWith([SECTIONS[0]]);

    expect(screen.queryByRole("navigation")).toBeNull();
  });
});
