import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { THEME_ID, ThemeProvider } from "@mui/material/styles";
import { mfTheme } from "@styles/theme/mfTheme";
import { ProjectRole } from "../../ProjectRole";
import { GetProjectRolesResponse } from "@api/axios/projectRolesApi";
import { ProjectRoleDto } from "@models/project-role/project-role-dto.model";
import { ProjectPortraitDto } from "@models/project-role/project-portrait-dto.model";
import { ProjectCastDto } from "@models/project-role/project-cast-dto.model";
import { projectRolesStoreActions } from "@src/store/projectRoles/projectRoles.actions";

vi.mock("@components/lazyPicture/LazyPicture", () => ({
  LazyPicture: ({ image }: { image?: { basename?: string } }) => (
    <img
      data-testid="lazy-picture"
      alt=""
      src={image?.basename ? `/files/${image.basename}` : "/placeholder.jpg"}
    />
  ),
}));

vi.mock("@api/hooks/useProjectRolesApi", () => ({
  useProjectRolesApi: () => ({
    loadProjectRoles: vi.fn().mockResolvedValue(true),
  }),
}));

const role = (fields: Partial<ProjectRoleDto> & { id: number }) =>
  ({
    name: `role-${fields.id}`,
    url: `/projekte/annie/rollen/${fields.id}/`,
    title: `Role ${fields.id}`,
    participants: [],
    child_ids: [],
    ...fields,
  }) as unknown as ProjectRoleDto;

const portrait = (id: number, title: string): ProjectPortraitDto => ({
  id,
  name: `portrait-${id}`,
  title,
  title_separable: title,
});

const cast = (id: number, title: string): ProjectCastDto => ({
  id,
  title,
  name: `cast-${id}`,
  url: "",
});

const store = (response: GetProjectRolesResponse): void => {
  projectRolesStoreActions.setProjectRoles(0, response);
};

/**
 * 1 page role; sections: 2 "Cast" (blocks 5 Grace, 6 Oliver with two casts), 3 "Orchester" (grid, sub-roles 7, 8),
 * 4 "Backstage" (teaser of the same project), 9 teaser of another project, 10 hidden.
 */
const storeAnnie = (): void =>
  store({
    roles: {
      1: role({ id: 1, child_ids: [2, 3, 4, 9, 10] }),
      2: role({ id: 2, title: "Cast", child_ids: [5, 6] }),
      5: role({
        id: 5,
        title: "Grace Farrell",
        participants: [
          { portrait_ids: [10], cast_ids: [100] },
          { portrait_ids: [11], cast_ids: [101] },
        ],
      }),
      6: role({
        id: 6,
        title: "Oliver Warbucks",
        participants: [
          { portrait_ids: [12], cast_ids: [100] },
          { portrait_ids: [], cast_ids: [101], amount_positions_available: 1 },
        ],
      }),
      3: role({ id: 3, title: "Orchester", child_ids: [7, 8] }),
      7: role({
        id: 7,
        title: "Violine",
        participants: [{ portrait_ids: [20] }],
      }),
      8: role({
        id: 8,
        title: "Cello",
        participants: [{ portrait_ids: [21] }],
      }),
      4: role({
        id: 4,
        title: "Backstage",
        display: "group_image",
        url: "/projekte/annie/rollen/backstage/",
        main_image: { basename: "group.jpg" } as never,
        participants: [{ portrait_ids: [30] }],
      }),
      9: role({
        id: 9,
        title: "Fremdes Team",
        display: "group_image",
        url: "/projekte/andere/rollen/team/",
        participants: [{ portrait_ids: [30] }],
      }),
      10: role({
        id: 10,
        title: "Versteckt",
        display: "hidden",
        participants: [{ portrait_ids: [31] }],
      }),
    } as unknown as GetProjectRolesResponse["roles"],
    casts: {
      100: cast(100, "Cast A"),
      101: cast(101, "Cast B"),
    },
    portraits: {
      10: portrait(10, "Anna A"),
      11: portrait(11, "Berta B"),
      12: portrait(12, "Carl C"),
      20: portrait(20, "Dora D"),
      21: portrait(21, "Emil E"),
      30: portrait(30, "Team T"),
      31: portrait(31, "Versteckt V"),
    },
  });

const renderRole = (search = "", path = "/projekte/annie/rollen/") => {
  const router = createMemoryRouter(
    [{ path: "*", element: <ProjectRole id={1} /> }],
    { initialEntries: [`${path}${search}`] }
  );

  return render(
    <ThemeProvider theme={{ [THEME_ID]: mfTheme }} noSsr defaultMode="light">
      <RouterProvider router={router} />
    </ThemeProvider>
  );
};

const rowOf = (name: string): HTMLElement => {
  const row = screen
    .getAllByTestId("project-role-list-row")
    .find((r) => within(r).queryByText(name));
  if (!row) {
    throw new Error(`no row with ${name}`);
  }
  return row;
};

describe("ProjectRole list view", () => {
  beforeEach(() => {
    projectRolesStoreActions.resetSlice();
  });

  it("shows cards without the parameter", async () => {
    storeAnnie();
    renderRole();

    expect(
      await screen.findAllByTestId("project-role-cast-columns")
    ).not.toHaveLength(0);
    expect(screen.queryByTestId("project-role-list")).toBeNull();
  });

  it("treats an unknown parameter value as cards", async () => {
    storeAnnie();
    renderRole("?ansicht=foo");

    expect(
      await screen.findAllByTestId("project-role-cast-columns")
    ).not.toHaveLength(0);
    expect(screen.queryByTestId("project-role-list")).toBeNull();
  });

  it("shows the list instead of the cards with ?ansicht=liste", async () => {
    storeAnnie();
    renderRole("?ansicht=liste");

    expect(
      (await screen.findAllByTestId("project-role-list")).length
    ).toBeGreaterThan(0);
    expect(screen.queryByTestId("project-role-cast-columns")).toBeNull();
    expect(screen.queryByTestId("project-role-portrait")).toBeNull();
  });

  it("keeps the section headings", async () => {
    storeAnnie();
    renderRole("?ansicht=liste");

    const sections = await screen.findAllByTestId("role-section");
    const titles = sections.map(
      (s) => s.querySelector(".subrole-title")?.textContent
    );

    expect(titles).toEqual(["Cast", "Orchester", "Backstage", "Fremdes Team"]);
  });

  it("shows a role without sub-roles as one row with name and, per cast, image and name", async () => {
    storeAnnie();
    renderRole("?ansicht=liste");

    await screen.findAllByTestId("project-role-list");
    const row = rowOf("Grace Farrell");

    expect(within(row).getByText("Cast A")).toBeInTheDocument();
    expect(within(row).getByText("Cast B")).toBeInTheDocument();
    expect(within(row).getByText("Anna A")).toBeInTheDocument();
    expect(within(row).getByText("Berta B")).toBeInTheDocument();
    expect(within(row).getAllByTestId("lazy-picture")).toHaveLength(2);
  });

  it("shows grid roles as one row per person with image, name and role", async () => {
    storeAnnie();
    renderRole("?ansicht=liste");

    await screen.findAllByTestId("project-role-list");
    const row = rowOf("Dora D");

    expect(within(row).getByText("Violine")).toBeInTheDocument();
    expect(within(row).getAllByTestId("lazy-picture")).toHaveLength(1);
    expect(within(rowOf("Emil E")).getByText("Cello")).toBeInTheDocument();
  });

  it("shows an open position like the cards do", async () => {
    storeAnnie();
    renderRole("?ansicht=liste");

    await screen.findAllByTestId("project-role-list");

    expect(
      within(rowOf("Oliver Warbucks")).getByText("Zu besetzen")
    ).toBeInTheDocument();
  });

  it("keeps a teaser a teaser: group image, title and link, no row", async () => {
    storeAnnie();
    renderRole("?ansicht=liste");

    const teaser = (await screen.findAllByTestId("role-section"))[2];

    expect(within(teaser).getByTestId("lazy-picture")).toHaveAttribute(
      "src",
      "/files/group.jpg"
    );
    expect(within(teaser).getByText("Backstage")).toBeInTheDocument();
    expect(within(teaser).queryByTestId("project-role-list-row")).toBeNull();
  });

  it("leaves hidden sub-trees out", async () => {
    storeAnnie();
    renderRole("?ansicht=liste");

    await screen.findAllByTestId("project-role-list");

    expect(screen.queryByText("Versteckt")).toBeNull();
    expect(screen.queryByText("Versteckt V")).toBeNull();
  });

  it("passes the view on to role links of the same project, not to others", async () => {
    storeAnnie();
    renderRole("?ansicht=liste");

    const sections = await screen.findAllByTestId("role-section");
    const same = within(sections[2]).getByRole("link", { name: "Mehr dazu…" });
    const other = within(sections[3]).getByRole("link", { name: "Mehr dazu…" });

    expect(same).toHaveAttribute(
      "href",
      "/projekte/annie/rollen/backstage/?ansicht=liste"
    );
    expect(other).toHaveAttribute("href", "/projekte/andere/rollen/team/");
  });

  it("adds no parameter to role links in the card view", async () => {
    storeAnnie();
    renderRole();

    const sections = await screen.findAllByTestId("role-section");

    expect(
      within(sections[2]).getByRole("link", { name: "Mehr dazu…" })
    ).toHaveAttribute("href", "/projekte/annie/rollen/backstage/");
  });
});

describe("ProjectRole list view of special roles", () => {
  beforeEach(() => {
    projectRolesStoreActions.resetSlice();
  });

  const openRows = (): HTMLElement[] =>
    screen
      .getAllByTestId("project-role-list-row")
      .filter((r) => within(r).queryByText("Zu besetzen"));

  it("keeps the view in links when the address has no trailing slash", async () => {
    storeAnnie();
    renderRole("?ansicht=liste", "/projekte/annie/rollen");

    const sections = await screen.findAllByTestId("role-section");

    expect(
      within(sections[2]).getByRole("link", { name: "Mehr dazu…" })
    ).toHaveAttribute(
      "href",
      "/projekte/annie/rollen/backstage/?ansicht=liste"
    );
  });

  it("names the role of an open position in a mixed grid row", async () => {
    store({
      roles: {
        1: role({ id: 1, child_ids: [2] }),
        2: role({ id: 2, title: "Orchester", child_ids: [3, 4] }),
        3: role({
          id: 3,
          title: "Violine",
          participants: [{ portrait_ids: [20] }],
        }),
        4: role({
          id: 4,
          title: "Harfe",
          participants: [{ portrait_ids: [], amount_positions_available: 2 }],
        }),
      } as unknown as GetProjectRolesResponse["roles"],
      casts: {},
      portraits: { 20: portrait(20, "Dora D") },
    });
    renderRole("?ansicht=liste");

    await screen.findAllByTestId("project-role-list");
    const rows = openRows();

    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(within(row).getByText("Harfe")).toBeInTheDocument();
    }
    expect(within(rowOf("Dora D")).getByText("Violine")).toBeInTheDocument();
  });

  it("lists a role with open positions only under each cast", async () => {
    store({
      roles: {
        1: role({ id: 1, child_ids: [2, 3] }),
        2: role({
          id: 2,
          title: "Pauke",
          participants: [
            {
              portrait_ids: [],
              cast_ids: [100],
              amount_positions_available: 1,
            },
            {
              portrait_ids: [],
              cast_ids: [101],
              amount_positions_available: 1,
            },
          ],
        }),
        3: role({
          id: 3,
          title: "Triangel",
          participants: [{ portrait_ids: [20], cast_ids: [100, 101] }],
        }),
      } as unknown as GetProjectRolesResponse["roles"],
      casts: { 100: cast(100, "Cast A"), 101: cast(101, "Cast B") },
      portraits: { 20: portrait(20, "Dora D") },
    });
    renderRole("?ansicht=liste");

    await screen.findAllByTestId("project-role-list");
    const casts = within(rowOf("Pauke")).getAllByTestId(
      "project-role-list-cast"
    );

    expect(casts).toHaveLength(2);
    for (const column of casts) {
      expect(within(column).getByText("Zu besetzen")).toBeInTheDocument();
    }
  });

  it("names the roles of a forced cast view like the cards do", async () => {
    store({
      roles: {
        1: role({ id: 1, child_ids: [2] }),
        2: role({
          id: 2,
          title: "Ensemble",
          display: "by_cast",
          child_ids: [3, 4],
        }),
        3: role({
          id: 3,
          title: "Violine",
          participants: [{ portrait_ids: [20], cast_ids: [100] }],
        }),
        4: role({
          id: 4,
          title: "Cello",
          participants: [{ portrait_ids: [21], cast_ids: [101] }],
        }),
      } as unknown as GetProjectRolesResponse["roles"],
      casts: { 100: cast(100, "Cast A"), 101: cast(101, "Cast B") },
      portraits: { 20: portrait(20, "Dora D"), 21: portrait(21, "Emil E") },
    });
    renderRole("?ansicht=liste");

    await screen.findAllByTestId("project-role-list");

    expect(within(rowOf("Dora D")).getByText("Violine")).toBeInTheDocument();
    expect(within(rowOf("Emil E")).getByText("Cello")).toBeInTheDocument();
  });
});

/** Page role 1 with sections: 2 and 3 one row each, 4 "Ensemble" with sub-role 7, 5 and 6 one row each. */
const storeMixed = (): void =>
  store({
    roles: {
      1: role({ id: 1, child_ids: [2, 3, 4, 5, 6] }),
      2: role({
        id: 2,
        title: "Grace Farrell",
        participants: [{ portrait_ids: [10], cast_ids: [100] }],
      }),
      3: role({
        id: 3,
        title: "Oliver Warbucks",
        participants: [{ portrait_ids: [11], cast_ids: [100] }],
      }),
      4: role({ id: 4, title: "Ensemble", child_ids: [7] }),
      7: role({
        id: 7,
        title: "Waisenkind",
        participants: [{ portrait_ids: [12], cast_ids: [100] }],
      }),
      5: role({
        id: 5,
        title: "Miss Hannigan",
        participants: [{ portrait_ids: [13], cast_ids: [100] }],
      }),
      6: role({
        id: 6,
        title: "Rooster Hannigan",
        participants: [{ portrait_ids: [14], cast_ids: [100] }],
      }),
    } as unknown as GetProjectRolesResponse["roles"],
    casts: { 100: cast(100, "Cast A") },
    portraits: {
      10: portrait(10, "Anna A"),
      11: portrait(11, "Berta B"),
      12: portrait(12, "Carl C"),
      13: portrait(13, "Dora D"),
      14: portrait(14, "Emil E"),
    },
  });

describe("ProjectRole list view of one-row sections", () => {
  beforeEach(() => {
    projectRolesStoreActions.resetSlice();
  });

  it("merges one-row sections into lists without headings and keeps the others", async () => {
    storeMixed();
    renderRole("?ansicht=liste");

    await screen.findAllByTestId("project-role-list");

    const sections = screen.getAllByTestId("role-section");
    expect(
      sections.map((s) => s.querySelector(".subrole-title")?.textContent)
    ).toEqual(["Ensemble"]);

    const groups = screen.getAllByTestId("role-list-rows");
    expect(
      groups.map((g) =>
        within(g)
          .getAllByTestId("project-role-list-row")
          .map((r) => r.querySelector(".role-list-name")?.textContent)
      )
    ).toEqual([
      ["Grace Farrell", "Oliver Warbucks"],
      ["Miss Hannigan", "Rooster Hannigan"],
    ]);

    // Page order: first group, section, second group.
    const order = [...document.querySelectorAll(".subroles-container > *")].map(
      (el) => el.getAttribute("data-testid")
    );
    expect(order).toEqual(["role-list-rows", "role-section", "role-list-rows"]);

    const link = within(groups[0]).getByRole("link", { name: "Grace Farrell" });
    expect(link).toHaveAttribute(
      "href",
      "/projekte/annie/rollen/2/?ansicht=liste"
    );
  });

  it("shows no jump bar when fewer than two sections keep a heading", async () => {
    storeMixed();
    renderRole("?ansicht=liste");

    await screen.findAllByTestId("project-role-list");

    expect(screen.queryByTestId("project-role-jumpbar")).toBeNull();
    expect(document.querySelector(".role-toolbar")).not.toBeNull();
  });

  it("keeps one heading per role in the cards view", async () => {
    storeMixed();
    renderRole();

    await screen.findAllByTestId("role-section");

    expect(screen.getAllByTestId("role-section")).toHaveLength(5);
    expect(screen.queryByTestId("role-list-rows")).toBeNull();
    expect(screen.getByTestId("project-role-jumpbar")).toBeInTheDocument();
  });
});

describe("ProjectRole list view rules", () => {
  beforeEach(() => {
    projectRolesStoreActions.resetSlice();
  });

  const rule = (row: Element, side: "Top" | "Bottom"): string =>
    getComputedStyle(row)[`border${side}Width`];

  it("draws rules between rows only and none below the last row of a list", async () => {
    storeAnnie();
    renderRole("?ansicht=liste");

    const lists = await screen.findAllByTestId("project-role-list");
    expect(lists.length).toBeGreaterThan(1);

    for (const list of lists) {
      const rows = list.querySelectorAll(":scope > .role-list-row");
      expect(rows.length).toBeGreaterThan(0);

      // No row carries a rule below itself, so no list ends with one.
      for (const row of rows) {
        expect(rule(row, "Bottom")).not.toBe("1px");
      }

      // The rule between two rows lies above the second one.
      for (const row of Array.from(rows).slice(1)) {
        expect(rule(row, "Top")).toBe("1px");
      }
    }
  });

  it("keeps the rule between lists that follow each other as one list", async () => {
    storeAnnie();
    renderRole("?ansicht=liste");

    const lists = await screen.findAllByTestId("project-role-list");
    const merged = lists.filter((list) =>
      list.previousElementSibling?.classList.contains("project-role-list")
    );
    // Grace Farrell and Oliver Warbucks are two lists in a row.
    expect(merged.length).toBeGreaterThan(0);

    for (const list of merged) {
      expect(rule(list.querySelector(".role-list-row")!, "Top")).toBe("1px");
    }

    // The first list of a run has no rule above its first row.
    const first = lists.find(
      (list) =>
        !list.previousElementSibling?.classList.contains("project-role-list")
    )!;
    expect(rule(first.querySelector(".role-list-row")!, "Top")).not.toBe("1px");
  });
});

/**
 * Page role 1 with the sections 2 "Cast" (sub-roles 3 and 4 with casts A and B, 5 with Cast A only, 6 without a
 * cast, 7 with a new Cast C) and 8 "Kinder" (9 with the casts listed as B, A).
 */
const storeTable = (): void =>
  store({
    roles: {
      1: role({ id: 1, child_ids: [2, 8] }),
      2: role({ id: 2, title: "Cast", child_ids: [3, 4, 5, 6, 7] }),
      3: role({
        id: 3,
        title: "Grace",
        participants: [
          { portrait_ids: [10], cast_ids: [100] },
          { portrait_ids: [11], cast_ids: [101] },
        ],
      }),
      4: role({
        id: 4,
        title: "Oliver",
        participants: [
          { portrait_ids: [12], cast_ids: [100] },
          { portrait_ids: [13], cast_ids: [101] },
        ],
      }),
      5: role({
        id: 5,
        title: "Cecile",
        participants: [{ portrait_ids: [14], cast_ids: [100] }],
      }),
      6: role({
        id: 6,
        title: "Ensemble",
        participants: [{ portrait_ids: [15] }],
      }),
      7: role({
        id: 7,
        title: "Rooster",
        participants: [{ portrait_ids: [16], cast_ids: [102] }],
      }),
      8: role({ id: 8, title: "Kinder", child_ids: [9] }),
      9: role({
        id: 9,
        title: "Molly",
        participants: [
          { portrait_ids: [17], cast_ids: [101] },
          { portrait_ids: [18], cast_ids: [100] },
        ],
      }),
    } as unknown as GetProjectRolesResponse["roles"],
    casts: {
      100: cast(100, "Cast A"),
      101: cast(101, "Cast B"),
      102: cast(102, "Cast C"),
    },
    portraits: {
      10: portrait(10, "P10"),
      11: portrait(11, "P11"),
      12: portrait(12, "P12"),
      13: portrait(13, "P13"),
      14: portrait(14, "P14"),
      15: portrait(15, "P15"),
      16: portrait(16, "P16"),
      17: portrait(17, "P17"),
      18: portrait(18, "P18"),
    },
  });

/** jsdom has no media queries: answer the table query as the given width would. */
const mockTableWidth = (isTable: boolean): void => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: isTable,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
};

describe("ProjectRole list view cast headers", () => {
  const original = window.matchMedia;

  beforeEach(() => {
    projectRolesStoreActions.resetSlice();
  });

  afterEach(() => {
    window.matchMedia = original;
  });

  it("shares one header per cast set in table width and drops the labels of the rows", async () => {
    mockTableWidth(true);
    storeTable();
    renderRole("?ansicht=liste");

    const headers = await screen.findAllByTestId("role-cast-header");

    // Cast: A+B (3, 4, 5), the row without a cast (6) stands alone, then C (7); Kinder: A+B again (a new section, a new header).
    expect(headers.map((h) => h.textContent)).toEqual([
      "Cast ACast B",
      "Cast C",
      "Cast ACast B",
    ]);
    expect(document.querySelector(".role-list-cast-title")).toBeNull();
    for (const header of headers) {
      for (const title of within(header).getAllByRole("columnheader")) {
        expect(title).toHaveClass("role-cast-header-title");
      }
    }
  });

  it("puts a row with fewer casts into the column of its cast and leaves the other empty", async () => {
    mockTableWidth(true);
    storeTable();
    renderRole("?ansicht=liste");

    await screen.findAllByTestId("role-cast-header");
    const cecile = within(rowOf("Cecile")).getAllByTestId(
      "project-role-list-cast"
    );
    const grace = within(rowOf("Grace")).getAllByTestId(
      "project-role-list-cast"
    );

    expect(cecile).toHaveLength(1);
    expect(cecile[0].style.gridColumn).toBe("1");
    expect(grace.map((c) => c.style.gridColumn)).toEqual(["1", "2"]);
  });

  it("places each cell in the column of its cast id", async () => {
    mockTableWidth(true);
    storeTable();
    renderRole("?ansicht=liste");

    await screen.findAllByTestId("role-cast-header");
    const molly = within(rowOf("Molly")).getAllByTestId(
      "project-role-list-cast"
    );
    const header = screen.getAllByTestId("role-cast-header")[2];
    const titles = within(header).getAllByRole("columnheader");
    const index = (name: string) =>
      titles.findIndex((t) => t.textContent === name);

    // Column of Cast A holds P18, column of Cast B holds P17.
    const byColumn = (n: number) =>
      molly.find((c) => c.style.gridColumn === String(n))?.textContent;
    expect(byColumn(index("Cast A") + 1)).toBe("P18");
    expect(byColumn(index("Cast B") + 1)).toBe("P17");
  });

  it("keeps the label in every row and shows no header below table width", async () => {
    mockTableWidth(false);
    storeTable();
    renderRole("?ansicht=liste");

    await screen.findAllByTestId("project-role-list");

    expect(screen.queryByTestId("role-cast-header")).toBeNull();
    const cells = screen.getAllByTestId("project-role-list-cast");
    expect(document.querySelectorAll(".role-list-cast-title")).toHaveLength(
      cells.length
    );
    expect(
      within(rowOf("Cecile"))
        .getAllByText(/^Cast /)
        .map((e) => e.textContent)
    ).toEqual(["Cast A"]);
  });
});
