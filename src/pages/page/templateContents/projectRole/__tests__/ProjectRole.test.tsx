import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { THEME_ID, ThemeProvider } from "@mui/material/styles";
import { mfTheme } from "@styles/theme/mfTheme";
import { ProjectRole } from "../ProjectRole";
import { GetProjectRolesResponse } from "@api/axios/projectRolesApi";
import { ProjectRoleDto } from "@models/project-role/project-role-dto.model";
import { ProjectPortraitDto } from "@models/project-role/project-portrait-dto.model";
import { ProjectCastDto } from "@models/project-role/project-cast-dto.model";
import { projectRolesStoreActions } from "@src/store/projectRoles/projectRoles.actions";

// Group image: renders a marker with the file name, so the tests can tell a real image from a placeholder.
vi.mock("@components/lazyPicture/LazyPicture", () => ({
  LazyPicture: ({ image }: { image?: { basename?: string } }) => (
    <img
      data-testid="lazy-picture"
      alt=""
      src={image?.basename ? `/files/${image.basename}` : "/placeholder.jpg"}
    />
  ),
}));

// Whether the bar or toolbar counts as stuck is measured from the layout, which jsdom does not have.
const stuck = vi.hoisted(() => ({ value: false }));
vi.mock("../functions/useIsStuck", () => ({
  useIsStuck: () => stuck.value,
}));

vi.mock("@api/hooks/useProjectRolesApi", () => ({
  useProjectRolesApi: () => ({
    loadProjectRoles: vi.fn().mockResolvedValue(true),
  }),
}));

// Cast: the component only reads the fields set here.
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

const store = (response: GetProjectRolesResponse): void => {
  projectRolesStoreActions.setProjectRoles(0, response);
};

const cast = (id: number, title: string): ProjectCastDto => ({
  id,
  title,
  name: `cast-${id}`,
  url: "",
});

const renderRole = (id: number, search = "") => {
  const router = createMemoryRouter(
    [{ path: "*", element: <ProjectRole id={id} /> }],
    { initialEntries: [`/projekte/annie/rollen/x/${search}`] }
  );

  const view = render(
    <ThemeProvider theme={{ [THEME_ID]: mfTheme }} noSsr defaultMode="light">
      <RouterProvider router={router} />
    </ThemeProvider>
  );

  return { ...view, router };
};

/** Opens the season menu and returns its entries. */
const openSeasonMenu = async (): Promise<HTMLElement[]> => {
  await userEvent.click(screen.getByTestId("project-role-season-menu"));

  return screen.findAllByRole("menuitem");
};

const columnTitles = (root: HTMLElement): string[] =>
  Array.from(root.querySelectorAll(".cast-title")).map(
    (el) => el.textContent ?? ""
  );

describe("ProjectRole cast columns", () => {
  beforeEach(() => {
    projectRolesStoreActions.resetSlice();
  });

  it("shows two casts as columns headed by the cast names", async () => {
    store({
      roles: {
        1: role({ id: 1, child_ids: [2] }),
        2: role({
          id: 2,
          title: "Grace",
          participants: [
            { portrait_ids: [10], cast_ids: [100] },
            { portrait_ids: [11], cast_ids: [101] },
          ],
        }),
      },
      casts: {
        100: cast(100, "Cast A"),
        101: cast(101, "Cast B"),
      },
      portraits: { 10: portrait(10, "Anna A"), 11: portrait(11, "Berta B") },
    });

    renderRole(1);

    const columns = await screen.findByTestId("project-role-cast-columns");

    expect(columnTitles(columns)).toEqual(["Cast A", "Cast B"]);

    const [first, second] = within(columns).getAllByTestId("project-role-cast");

    expect(within(first).getByText("Anna A")).toBeInTheDocument();
    expect(within(second).getByText("Berta B")).toBeInTheDocument();
  });

  it("shows three casts as columns headed by the cast names", async () => {
    store({
      roles: {
        1: role({ id: 1, child_ids: [2] }),
        2: role({
          id: 2,
          title: "Annie",
          participants: [
            { portrait_ids: [10], cast_ids: [100] },
            { portrait_ids: [11], cast_ids: [101] },
            { portrait_ids: [12], cast_ids: [102] },
          ],
        }),
      },
      casts: {
        100: cast(100, "Cast A"),
        101: cast(101, "Cast B"),
        102: cast(102, "Cast C"),
      },
      portraits: {
        10: portrait(10, "Anna A"),
        11: portrait(11, "Berta B"),
        12: portrait(12, "Clara C"),
      },
    });

    renderRole(1);

    const columns = await screen.findByTestId("project-role-cast-columns");

    expect(columnTitles(columns)).toEqual(["Cast A", "Cast B", "Cast C"]);
    expect(within(columns).getAllByTestId("project-role-cast")).toHaveLength(3);
    expect(columns).toHaveClass("casts-3");
  });

  it("scrolls the columns instead of the page on narrow screens", async () => {
    store({
      roles: {
        1: role({
          id: 1,
          participants: [
            { portrait_ids: [10], cast_ids: [100] },
            { portrait_ids: [11], cast_ids: [101] },
          ],
        }),
      },
      casts: { 100: cast(100, "Cast A"), 101: cast(101, "Cast B") },
      portraits: { 10: portrait(10, "Anna A"), 11: portrait(11, "Berta B") },
    });

    renderRole(1);

    const columns = await screen.findByTestId("project-role-cast-columns");
    const style = getComputedStyle(columns);

    expect(style.overflowX).toBe("auto");
    expect(style.gridAutoFlow).toBe("column");
  });

  it("shows a person once per cast when the role lists them twice", async () => {
    store({
      roles: {
        1: role({
          id: 1,
          participants: [
            { portrait_ids: [10], cast_ids: [100] },
            { portrait_ids: [10], cast_ids: [100] },
            { portrait_ids: [11], cast_ids: [101] },
            // No cast: the person is shown in every cast column.
            { portrait_ids: [10] },
          ],
        }),
      },
      casts: { 100: cast(100, "Cast A"), 101: cast(101, "Cast B") },
      portraits: { 10: portrait(10, "Anna A"), 11: portrait(11, "Berta B") },
    });

    renderRole(1);

    const columns = await screen.findByTestId("project-role-cast-columns");
    const [first, second] = within(columns).getAllByTestId("project-role-cast");

    expect(within(first).getAllByText("Anna A")).toHaveLength(1);
    expect(within(second).getAllByText("Anna A")).toHaveLength(1);
    expect(within(second).getAllByText("Berta B")).toHaveLength(1);
  });

  it("keeps the block page format without cast columns", async () => {
    // Block page: the roles below it carry the portraits, without cast_ids.
    store({
      roles: {
        5: role({
          id: 5,
          title: "Besetzung A",
          child_ids: [6, 7],
        }),
        6: role({
          id: 6,
          title: "Annie",
          participants: [{ portrait_ids: [10] }],
        }),
        7: role({
          id: 7,
          title: "Molly",
          participants: [{ portrait_ids: [11] }],
        }),
      },
      casts: {},
      portraits: { 10: portrait(10, "Anna A"), 11: portrait(11, "Berta B") },
    });

    renderRole(5);

    expect(await screen.findByText("Anna A")).toBeInTheDocument();
    expect(screen.getByText("Berta B")).toBeInTheDocument();
    expect(screen.getAllByTestId("project-role-portrait")).toHaveLength(2);
    expect(screen.queryByTestId("project-role-cast-columns")).toBeNull();
  });
});

describe("ProjectRole cast column layout", () => {
  beforeEach(() => {
    projectRolesStoreActions.resetSlice();
  });

  /** Stores a container role with one by-cast subrole that has a description and portraits in two casts. */
  const storeByCastSubrole = (): void => {
    store({
      roles: {
        1: role({ id: 1, child_ids: [2] }),
        2: role({
          id: 2,
          description: "<p>Ward / Cordell Hull</p>",
          participants: [
            { portrait_ids: [10], cast_ids: [100] },
            { portrait_ids: [11], cast_ids: [101] },
          ],
        }),
      },
      casts: { 100: cast(100, "Cast A"), 101: cast(101, "Cast B") },
      portraits: { 10: portrait(10, "Anna A"), 11: portrait(11, "Berta B") },
    });
  };

  it("leaves room above and below the columns, so the scroll box does not cut off the card shadows", async () => {
    storeByCastSubrole();
    renderRole(1);

    const style = getComputedStyle(
      await screen.findByTestId("project-role-cast-columns")
    );

    expect(parseFloat(style.paddingTop)).toBeGreaterThan(0);
    expect(parseFloat(style.paddingBottom)).toBeGreaterThan(0);
  });

  it("starts the role description at the left edge like the title, not centred in the measure", async () => {
    storeByCastSubrole();
    const { container } = renderRole(1);

    await screen.findByTestId("project-role-cast-columns");
    const paragraph = container.querySelector(".subrole-description p");

    expect(paragraph).not.toBeNull();
    expect(getComputedStyle(paragraph as Element).alignSelf).toBe("flex-start");
  });

  it("sets the description as a subline right below the title, with the actions close below it", async () => {
    storeByCastSubrole();
    const { container } = renderRole(1);

    await screen.findByTestId("project-role-cast-columns");
    const description = container.querySelector(".subrole-description");
    const actions = container.querySelector(".subrole-actions");

    expect(getComputedStyle(description as Element).marginTop).toBe("-12px");
    expect(getComputedStyle(actions as Element).marginTop).toBe("-8px");
  });

  it("keeps the usual gap between title and actions without a description", async () => {
    store({
      roles: {
        1: role({ id: 1, child_ids: [2] }),
        2: role({
          id: 2,
          participants: [{ portrait_ids: [10], cast_ids: [100] }],
        }),
      },
      casts: { 100: cast(100, "Cast A") },
      portraits: { 10: portrait(10, "Anna A") },
    });
    const { container } = renderRole(1);

    await screen.findByTestId("project-role-cast-columns");
    const actions = container.querySelector(".subrole-actions");

    expect(actions).not.toBeNull();
    expect(getComputedStyle(actions as Element).marginTop).not.toBe("-8px");
  });
});

describe("ProjectRole nested layout", () => {
  beforeEach(() => {
    projectRolesStoreActions.resetSlice();
  });

  const GROUP_IMAGE = { basename: "group.jpg" } as never;

  const sectionTitles = (): string[] =>
    screen
      .getAllByTestId("role-section")
      .map((el) => el.querySelector(".subrole-title")?.textContent ?? "");

  /** Annie pattern: child casts on the role, adult casts in a group, orchestra and teams without casts. */
  const storeAnnie = (): void => {
    store({
      roles: {
        1: role({ id: 1, child_ids: [2, 3, 6, 7] }),
        2: role({
          id: 2,
          title: "Annie",
          participants: [{ portrait_ids: [10, 11], cast_ids: [100, 101] }],
        }),
        3: role({ id: 3, title: "Cast", child_ids: [4, 5] }),
        4: role({
          id: 4,
          title: "Grace Farrell",
          participants: [{ portrait_ids: [12, 13], cast_ids: [200, 201] }],
        }),
        5: role({
          id: 5,
          title: "Oliver Warbucks",
          participants: [{ portrait_ids: [14, 15], cast_ids: [200, 201] }],
        }),
        6: role({
          id: 6,
          title: "Orchester",
          child_ids: [8],
        }),
        8: role({
          id: 8,
          title: "Violine",
          participants: [{ portrait_ids: [16] }],
        }),
        7: role({
          id: 7,
          title: "Backstage",
          display: "group_image",
          main_image: GROUP_IMAGE,
          participants: [{ portrait_ids: [17] }],
        }),
      },
      casts: {
        100: cast(100, "Cast C"),
        101: cast(101, "Cast D"),
        200: cast(200, "Cast A"),
        201: cast(201, "Cast B"),
      },
      portraits: Object.fromEntries(
        [10, 11, 12, 13, 14, 15, 16, 17].map((id) => [
          id,
          portrait(id, `Person ${id}`),
        ])
      ),
    });
  };

  it("draws the first level as sections in the order of the child ids", async () => {
    storeAnnie();
    renderRole(1);

    await screen.findAllByTestId("role-section");

    expect(sectionTitles()).toEqual([
      "Annie",
      "Cast",
      "Orchester",
      "Backstage",
    ]);
    expect(screen.getAllByTestId("role-section").map((el) => el.id)).toEqual([
      "role-2",
      "role-3",
      "role-6",
      "role-7",
    ]);
  });

  it("shows only the child casts under the role and only the adult casts in the cast group", async () => {
    storeAnnie();
    renderRole(1);

    const [annie, cast] = await screen.findAllByTestId("role-section");

    expect(columnTitles(annie)).toEqual(["Cast C", "Cast D"]);

    const blocks = within(cast).getAllByTestId("project-subrole");
    expect(
      blocks.map((b) => b.querySelector(".subrole-title")?.textContent)
    ).toEqual(["Grace Farrell", "Oliver Warbucks"]);

    for (const block of blocks) {
      expect(columnTitles(block)).toEqual(["Cast A", "Cast B"]);
    }
    expect(columnTitles(cast)).not.toContain("Cast C");
  });

  it("shows a role without casts as one grid with the sub-role names in the cards", async () => {
    storeAnnie();
    renderRole(1);

    const orchestra = (await screen.findAllByTestId("role-section"))[2];

    expect(
      within(orchestra).getAllByTestId("project-role-portrait")
    ).toHaveLength(1);
    expect(within(orchestra).getByText("Violine")).toBeInTheDocument();
    expect(
      within(orchestra).queryByTestId("project-role-cast-columns")
    ).toBeNull();
    expect(within(orchestra).queryByTestId("project-subrole")).toBeNull();
  });

  it("shows a teaser with group image, title and link, without portraits", async () => {
    storeAnnie();
    renderRole(1);

    const teaser = (await screen.findAllByTestId("role-section"))[3];

    expect(within(teaser).getByTestId("lazy-picture")).toHaveAttribute(
      "src",
      "/files/group.jpg"
    );
    expect(within(teaser).getByText("Backstage")).toBeInTheDocument();
    expect(
      within(teaser).getByRole("link", { name: "Mehr dazu…" })
    ).toHaveAttribute("href", "/projekte/annie/rollen/7/");
    expect(within(teaser).queryByTestId("project-role-portrait")).toBeNull();
  });

  const twoTeams = (mainImage: unknown): void =>
    store({
      roles: {
        1: role({ id: 1, child_ids: [2] }),
        2: role({
          id: 2,
          title: "Maske",
          display: "group_image",
          main_image: mainImage as never,
        }),
      },
      casts: {},
      portraits: {},
    });

  it("reserves the final box of a teaser for the placeholder and for a real image", async () => {
    twoTeams(undefined);
    const { unmount } = renderRole(1);
    let box = (await screen.findByTestId("role-section")).querySelector(
      ".group-image"
    ) as HTMLElement;

    expect(box.style.width).toBe("560px");
    expect(box.style.aspectRatio).toBe("1500 / 650");
    unmount();

    projectRolesStoreActions.resetSlice();
    twoTeams({ basename: "t.jpg", width: 800, height: 800 });
    renderRole(1);
    box = (await screen.findByTestId("role-section")).querySelector(
      ".group-image"
    ) as HTMLElement;

    expect(box.style.width).toBe("320px");
    expect(box.style.aspectRatio).toBe("800 / 800");
  });

  it("a real teaser image without dimensions keeps a box without a fixed size", async () => {
    twoTeams({ basename: "t.jpg" });
    renderRole(1);
    const box = (await screen.findByTestId("role-section")).querySelector(
      ".group-image"
    ) as HTMLElement;

    expect(box.style.aspectRatio).toBe("");
    expect(within(box).getByTestId("lazy-picture")).toBeInTheDocument();
  });

  it("draws no empty box for a non-empty image list", async () => {
    twoTeams([{ basename: "t.jpg" }]);
    renderRole(1);
    const section = await screen.findByTestId("role-section");

    expect(section.querySelector(".group-image")).toBeNull();
    expect(within(section).getByText("Maske")).toBeInTheDocument();
  });

  it("teaser without main_image shows title, link and a decorative placeholder", async () => {
    store({
      roles: {
        1: role({ id: 1, child_ids: [2, 3] }),
        2: role({
          id: 2,
          title: "Maske",
          display: "group_image",
          participants: [{ portrait_ids: [10] }],
        }),
        3: role({
          id: 3,
          title: "Technik",
          display: "group_image",
          participants: [{ portrait_ids: [10] }],
        }),
      },
      casts: {},
      portraits: { 10: portrait(10, "Anna A") },
    });
    renderRole(1);

    const teaser = (await screen.findAllByTestId("role-section"))[0];

    expect(within(teaser).queryByTestId("lazy-picture")).toBeNull();
    // Decorative: empty alt, so it has no role "img".
    expect(within(teaser).queryByRole("img")).toBeNull();
    const placeholder = teaser.querySelector(".group-image img");
    expect(placeholder).toHaveAttribute("alt", "");
    expect(placeholder?.getAttribute("src")).toMatch(
      /^\/img\/portrait-group\/portrait-placeholder-group-[1-4]\.jpg$/
    );
    expect(within(teaser).getByText("Maske")).toBeInTheDocument();
    expect(
      within(teaser).getByRole("link", { name: "Mehr dazu…" })
    ).toBeInTheDocument();
  });

  it("draws a third level as nested blocks with smaller headings", async () => {
    store({
      roles: {
        1: role({ id: 1, child_ids: [2] }),
        2: role({ id: 2, title: "Ebene eins", child_ids: [3] }),
        3: role({ id: 3, title: "Ebene zwei", child_ids: [4] }),
        4: role({
          id: 4,
          title: "Ebene drei",
          participants: [{ portrait_ids: [10], cast_ids: [100] }],
        }),
      },
      casts: { 100: cast(100, "Cast A") },
      portraits: { 10: portrait(10, "Anna A") },
    });
    renderRole(1);

    const [section] = await screen.findAllByTestId("role-section");

    expect(
      within(section).getByRole("heading", { level: 2, name: "Ebene eins" })
    ).toBeInTheDocument();
    expect(
      within(section).getByRole("heading", { level: 3, name: "Ebene zwei" })
    ).toBeInTheDocument();
    expect(
      within(section).getByRole("heading", { level: 4, name: "Ebene drei" })
    ).toBeInTheDocument();
    expect(columnTitles(section)).toEqual(["Cast A"]);
  });

  it("shows the own portraits of the page role before its sections", async () => {
    store({
      roles: {
        1: role({
          id: 1,
          participants: [{ portrait_ids: [10], cast_ids: [100] }],
          child_ids: [2],
        }),
        2: role({
          id: 2,
          title: "Unterrolle",
          participants: [{ portrait_ids: [11], cast_ids: [100] }],
        }),
      },
      casts: { 100: cast(100, "Cast A") },
      portraits: { 10: portrait(10, "Anna A"), 11: portrait(11, "Berta B") },
    });
    renderRole(1);

    const section = (await screen.findAllByTestId("role-section"))[0];
    const own = screen.getByText("Anna A");

    expect(
      own.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(section).not.toContainElement(own);
  });

  it("shows a page role without casts as one grid without sections", async () => {
    store({
      roles: {
        1: role({ id: 1, child_ids: [2, 3] }),
        2: role({
          id: 2,
          title: "Violine",
          participants: [{ portrait_ids: [10] }],
        }),
        3: role({
          id: 3,
          title: "Cello",
          participants: [{ portrait_ids: [11] }],
        }),
      },
      casts: {},
      portraits: { 10: portrait(10, "Anna A"), 11: portrait(11, "Berta B") },
    });
    renderRole(1);

    await screen.findByText("Anna A");

    expect(screen.queryAllByTestId("role-section")).toHaveLength(0);
    expect(screen.getAllByTestId("project-role-portrait")).toHaveLength(2);
    expect(screen.getByText("Violine")).toBeInTheDocument();
    expect(screen.getByText("Cello")).toBeInTheDocument();
  });

  it("keeps teasers next to the grid of a page role without casts", async () => {
    store({
      roles: {
        1: role({ id: 1, child_ids: [2, 3] }),
        2: role({
          id: 2,
          title: "Violine",
          participants: [{ portrait_ids: [10] }],
        }),
        3: role({
          id: 3,
          title: "Maske",
          display: "group_image",
          participants: [{ portrait_ids: [11] }],
        }),
      },
      casts: {},
      portraits: { 10: portrait(10, "Anna A"), 11: portrait(11, "Berta B") },
    });
    renderRole(1);

    await screen.findByText("Anna A");

    expect(screen.getAllByTestId("project-role-portrait")).toHaveLength(1);
    expect(screen.getAllByTestId("role-section")).toHaveLength(1);
    expect(screen.getByText("Maske")).toBeInTheDocument();
    expect(screen.queryByText("Berta B")).toBeNull();
  });

  it("renders a role of an old browser state with view_type and no display automatically", async () => {
    store({
      roles: {
        1: {
          ...role({ id: 1, child_ids: [2] }),
          view_type: "as_block",
        } as never,
        2: {
          ...role({
            id: 2,
            title: "Alt",
            participants: [{ portrait_ids: [10], cast_ids: [100] }],
          }),
          view_type: "subroles_teaser",
        } as never,
      },
      casts: { 100: cast(100, "Cast A") },
      portraits: { 10: portrait(10, "Anna A") },
    });
    const { container } = renderRole(1);

    expect(await screen.findByText("Anna A")).toBeInTheDocument();
    expect(container.querySelector('[class*="view-type"]')).toBeNull();
  });

  it("breaks a long name without separation point inside the card", async () => {
    store({
      roles: {
        1: role({
          id: 1,
          participants: [{ portrait_ids: [10] }],
        }),
      },
      casts: {},
      portraits: { 10: portrait(10, "Wiesenthalerstrasse") },
    });
    const { container } = renderRole(1);

    await screen.findByText("Wiesenthalerstrasse");
    const title = container.querySelector(".portrait-title") as Element;

    expect(["break-word", "anywhere"]).toContain(
      getComputedStyle(title).overflowWrap
    );
  });

  it("renders no stray text for a page without any portraits", async () => {
    store({
      roles: { 1: role({ id: 1, child_ids: [] }) },
      casts: {},
      portraits: {},
    });
    const { container } = renderRole(1);

    const root = await screen.findByTestId("project-role");

    expect(root.textContent).toBe("");
    expect(container.textContent).not.toContain("0");
  });

  it("shows the teams of a page that has group images only", async () => {
    const image = { basename: "team.jpg" } as never;
    store({
      roles: {
        1: role({ id: 1, display: "group_image", child_ids: [2, 3] }),
        2: role({
          id: 2,
          title: "Maske",
          display: "group_image",
          main_image: image,
        }),
        3: role({
          id: 3,
          title: "Technik",
          display: "group_image",
          main_image: image,
        }),
      },
      casts: {},
      portraits: {},
    });
    renderRole(1);

    const sections = await screen.findAllByTestId("role-section");

    expect(sections).toHaveLength(2);
    expect(screen.getAllByTestId("lazy-picture")).toHaveLength(2);
    expect(screen.getByTestId("project-role").textContent).not.toMatch(/^0/);
  });

  it("stacks the teams one below the other from the left edge and caps the height of a group image", async () => {
    const image = { basename: "team.jpg" } as never;
    store({
      roles: {
        1: role({ id: 1, display: "group_image", child_ids: [2, 3] }),
        2: role({
          id: 2,
          title: "Maske",
          display: "group_image",
          main_image: image,
        }),
        3: role({
          id: 3,
          title: "Technik",
          display: "group_image",
          main_image: image,
        }),
      },
      casts: {},
      portraits: {},
    });
    const { container } = renderRole(1);

    await screen.findAllByTestId("role-section");

    const group = container.querySelector(".teaser-group") as Element;
    const teaser = group.querySelector(".kind-teaser") as Element;
    const image2 = group.querySelector(".group-image img") as Element;

    expect(getComputedStyle(group).flexDirection).toBe("column");
    expect(getComputedStyle(group).flexWrap).not.toBe("wrap");
    expect(getComputedStyle(teaser).alignItems).toBe("flex-start");
    expect(getComputedStyle(image2).maxHeight).toBe("320px");
    expect(getComputedStyle(image2).maxWidth).toBe("100%");
    expect(
      getComputedStyle(teaser.querySelector(".subrole-title") as Element)
        .fontSize
    ).toBe("1.5rem");
  });

  it("shows neither jump bar nor view toggle on a page with teasers only", async () => {
    const image = { basename: "team.jpg" } as never;
    store({
      roles: {
        1: role({ id: 1, child_ids: [2, 3, 4] }),
        2: role({
          id: 2,
          title: "Maske",
          display: "group_image",
          main_image: image,
        }),
        3: role({
          id: 3,
          title: "Technik",
          display: "group_image",
          main_image: image,
        }),
        4: role({
          id: 4,
          title: "Kasse",
          display: "group_image",
          main_image: image,
        }),
      },
      casts: {},
      portraits: {},
    });
    renderRole(1);

    await screen.findAllByTestId("role-section");

    expect(screen.getAllByTestId("role-section")).toHaveLength(3);
    expect(screen.queryByRole("navigation", { name: "Abschnitte" })).toBeNull();
    expect(screen.queryByTestId("project-role-view-toggle")).toBeNull();
  });

  it("keeps the view toggle for a grid that stands next to teasers", async () => {
    store({
      roles: {
        1: role({ id: 1, child_ids: [2, 3, 4] }),
        2: role({ id: 2, participants: [{ portrait_ids: [10] }] }),
        3: role({
          id: 3,
          title: "Technik",
          display: "group_image",
          main_image: { basename: "team.jpg" } as never,
        }),
        4: role({
          id: 4,
          title: "Kasse",
          display: "group_image",
          main_image: { basename: "team.jpg" } as never,
        }),
      },
      casts: {},
      portraits: { 10: portrait(10, "Person 10") },
    });
    renderRole(1);

    await screen.findAllByTestId("role-section");

    expect(screen.queryByRole("navigation", { name: "Abschnitte" })).toBeNull();
    expect(screen.getAllByTestId("project-role-view-toggle")).toHaveLength(1);
  });
});

describe("ProjectRole jump bar", () => {
  beforeEach(() => {
    projectRolesStoreActions.resetSlice();
    // The season menu shows while the bar sticks; most tests here look at it. The rest state sets this to false.
    stuck.value = true;
  });

  const season = (id: number) => ({
    id,
    name: `season-${id}`,
    title: `Staffel ${id}`,
    url: "",
  });

  const storeSeasons = (): void => {
    store({
      roles: {
        1: role({ id: 1, child_ids: [2, 3, 4] }),
        2: role({
          id: 2,
          title: "Annie",
          participants: [
            { portrait_ids: [10], cast_ids: [100], season_ids: [1, 2] },
          ],
        }),
        3: role({
          id: 3,
          title: "Nur Staffel Eins",
          participants: [
            { portrait_ids: [11], cast_ids: [100], season_ids: [1] },
          ],
        }),
        4: role({
          id: 4,
          title: "Staffel Zwei",
          participants: [
            { portrait_ids: [12], cast_ids: [100], season_ids: [2] },
          ],
        }),
      },
      casts: { 100: cast(100, "Cast C") },
      portraits: Object.fromEntries(
        [10, 11, 12].map((id) => [id, portrait(id, `Person ${id}`)])
      ),
      seasons: { 1: season(1), 2: season(2) },
    } as unknown as GetProjectRolesResponse);
  };

  const barEntries = (): string[] =>
    Array.from(
      screen
        .getByRole("navigation", { name: "Abschnitte" })
        .querySelectorAll("a")
    ).map((a) => a.textContent ?? "");

  it("shows one entry per section, with the toggle in the bar", async () => {
    storeSeasons();
    const { container } = renderRole(1, "?season=1");

    await screen.findAllByTestId("role-section");

    expect(barEntries()).toEqual(["Annie", "Nur Staffel Eins"]);
    expect(screen.getAllByTestId("project-role-view-toggle")).toHaveLength(1);
    expect(container.querySelector(".role-toolbar")).toBeNull();
  });

  it("drops the entry of a section the selected season leaves empty", async () => {
    storeSeasons();
    renderRole(1, "?season=2");

    await screen.findAllByTestId("role-section");

    expect(barEntries()).toEqual(["Annie", "Staffel Zwei"]);
  });

  it("offers no season that only a hidden or teaser sub-tree has", async () => {
    store({
      roles: {
        1: role({ id: 1, child_ids: [2, 3, 4] }),
        2: role({
          id: 2,
          title: "Annie",
          participants: [
            { portrait_ids: [10], cast_ids: [100], season_ids: [1] },
          ],
        }),
        3: role({
          id: 3,
          title: "Versteckt",
          display: "hidden",
          participants: [{ portrait_ids: [11], season_ids: [2] }],
        }),
        4: role({
          id: 4,
          title: "Team",
          display: "group_image",
          main_image: { basename: "team.jpg" } as never,
          participants: [{ portrait_ids: [12], season_ids: [3] }],
        }),
      },
      casts: { 100: cast(100, "Cast A") },
      portraits: Object.fromEntries(
        [10, 11, 12].map((id) => [id, portrait(id, `Person ${id}`)])
      ),
      seasons: { 1: season(1), 2: season(2), 3: season(3) },
    } as unknown as GetProjectRolesResponse);
    renderRole(1);

    await screen.findAllByTestId("role-section");

    expect(screen.queryByTestId("project-role-season-menu")).toBeNull();
  });

  it("shows the season now shown on the menu button", async () => {
    storeSeasons();
    renderRole(1, "?season=2");

    await screen.findAllByTestId("role-section");

    expect(screen.getByTestId("project-role-season-menu")).toHaveTextContent(
      "Staffel 2"
    );
    expect(screen.getByTestId("project-role-season-menu")).toHaveAttribute(
      "aria-haspopup",
      "menu"
    );
  });

  it("links each season to this page with the chosen view kept", async () => {
    storeSeasons();
    renderRole(1, "?ansicht=liste&season=1");

    await screen.findByTestId("project-role-season-menu");
    await openSeasonMenu();

    expect(screen.getByRole("menuitem", { name: "Staffel 1" })).toHaveAttribute(
      "href",
      "/projekte/annie/rollen/x/?ansicht=liste&season=1"
    );
    expect(screen.getByRole("menuitem", { name: "Staffel 2" })).toHaveAttribute(
      "href",
      "/projekte/annie/rollen/x/?ansicht=liste&season=2"
    );
  });

  it("links to this page without a view parameter in the cards view", async () => {
    storeSeasons();
    renderRole(1);

    await screen.findAllByTestId("role-section");
    await openSeasonMenu();

    expect(screen.getByRole("menuitem", { name: "Staffel 2" })).toHaveAttribute(
      "href",
      "/projekte/annie/rollen/x/?season=2"
    );
  });

  it("switches the season on this page and keeps the view", async () => {
    storeSeasons();
    const { router } = renderRole(1, "?ansicht=liste");

    await screen.findByTestId("project-role-season-menu");
    await openSeasonMenu();
    await userEvent.click(screen.getByRole("menuitem", { name: "Staffel 2" }));

    expect(router.state.location.pathname).toBe("/projekte/annie/rollen/x/");
    expect(router.state.location.search).toBe("?ansicht=liste&season=2");
    expect(screen.getByTestId("project-role-season-menu")).toHaveTextContent(
      "Staffel 2"
    );
    // Closed again after the choice.
    expect(screen.queryByRole("menuitem")).toBeNull();
  });

  it("marks only the shown season as current", async () => {
    storeSeasons();
    renderRole(1, "?season=2");

    await screen.findAllByTestId("role-section");
    await openSeasonMenu();

    const shown = screen.getByRole("menuitem", { name: "Staffel 2" });
    const other = screen.getByRole("menuitem", { name: "Staffel 1" });
    expect(shown).toHaveAttribute("aria-current", "true");
    expect(shown).toHaveClass("Mui-selected");
    expect(other).not.toHaveAttribute("aria-current");
    expect(other).not.toHaveClass("Mui-selected");
  });

  it("marks the first season as current while none is chosen", async () => {
    storeSeasons();
    renderRole(1);

    await screen.findAllByTestId("role-section");
    await openSeasonMenu();

    expect(screen.getByRole("menuitem", { name: "Staffel 1" })).toHaveAttribute(
      "aria-current",
      "true"
    );
    expect(
      screen.getByRole("menuitem", { name: "Staffel 2" })
    ).not.toHaveAttribute("aria-current");
  });

  // One person without a season, one for each of two seasons.
  const storeUnboundSeasons = (
    seasons: Record<number, unknown>,
    secondSeasonId = 2
  ): void => {
    store({
      roles: {
        1: role({ id: 1, child_ids: [2, 3, 4] }),
        2: role({
          id: 2,
          title: "Ohne Staffel",
          participants: [{ portrait_ids: [10], cast_ids: [100] }],
        }),
        3: role({
          id: 3,
          title: "Staffel Eins",
          participants: [
            { portrait_ids: [11], cast_ids: [100], season_ids: [1] },
          ],
        }),
        4: role({
          id: 4,
          title: "Staffel Zwei",
          participants: [
            {
              portrait_ids: [12],
              cast_ids: [100],
              season_ids: [secondSeasonId],
            },
          ],
        }),
      },
      casts: { 100: cast(100, "Cast C") },
      portraits: Object.fromEntries(
        [10, 11, 12].map((id) => [id, portrait(id, `Person ${id}`)])
      ),
      seasons,
    } as unknown as GetProjectRolesResponse);
  };

  it("offers no season entry for people without a season", async () => {
    storeUnboundSeasons({ 1: season(1), 2: season(2) });
    renderRole(1);

    await screen.findAllByTestId("role-section");

    const entries = (await openSeasonMenu()).map((a) => a.textContent);
    expect(entries).toEqual(["Staffel 1", "Staffel 2"]);
  });

  it("shows people without a season in every season", async () => {
    storeUnboundSeasons({ 1: season(1), 2: season(2) });

    for (const chosen of ["1", "2"]) {
      const { unmount } = renderRole(1, `?season=${chosen}`);
      await screen.findAllByTestId("role-section");
      expect(screen.getByText("Person 10")).toBeInTheDocument();
      unmount();
    }
  });

  it("treats season 0 in the address as invalid and shows the first season", async () => {
    storeUnboundSeasons({ 1: season(1), 2: season(2) });
    renderRole(1, "?season=0");

    await screen.findAllByTestId("role-section");

    expect(screen.getByTestId("project-role-season-menu")).toHaveTextContent(
      "Staffel 1"
    );
    expect(screen.getByText("Person 11")).toBeInTheDocument();
    expect(screen.getByText("Person 10")).toBeInTheDocument();
  });

  it("offers no switch when only one real season remains", async () => {
    storeUnboundSeasons({ 1: season(1) }, 1);
    renderRole(1);

    await screen.findAllByTestId("role-section");

    expect(screen.queryByTestId("project-role-season-menu")).toBeNull();
  });

  const storeOneSection = (): void =>
    store({
      roles: {
        1: role({ id: 1, child_ids: [2] }),
        2: role({
          id: 2,
          title: "Annie",
          participants: [
            { portrait_ids: [10], cast_ids: [100], season_ids: [1, 2] },
          ],
        }),
      },
      casts: { 100: cast(100, "Cast C") },
      portraits: { 10: portrait(10, "Person 10") },
      seasons: { 1: season(1), 2: season(2) },
    } as unknown as GetProjectRolesResponse);

  it("carries the season menu in the jump bar, next to the toggle, while the bar sticks", async () => {
    storeSeasons();
    const { container } = renderRole(1, "?season=1");

    await screen.findAllByTestId("role-section");

    const bar = container.querySelector(".role-jumpbar");
    expect(bar).not.toBeNull();
    expect(
      within(bar as HTMLElement).getByTestId("project-role-season-menu")
    ).toBeInTheDocument();
    expect(
      within(bar as HTMLElement).getByTestId("project-role-view-toggle")
    ).toBeInTheDocument();
    expect(container.querySelector(".role-toolbar")).toBeNull();
  });

  it("shows a row of season buttons above the bar and no menu while the bar rests", async () => {
    stuck.value = false;
    storeSeasons();
    const { container } = renderRole(1, "?season=2");

    await screen.findAllByTestId("role-section");

    const group = screen.getByRole("group", { name: "Spielzeit" });
    const buttons = within(group).getAllByRole("link");
    expect(buttons.map((a) => a.textContent)).toEqual([
      "Staffel 1",
      "Staffel 2",
    ]);
    expect(buttons[0]).toHaveAttribute(
      "href",
      "/projekte/annie/rollen/x/?season=1"
    );
    expect(buttons[1]).toHaveAttribute("aria-current", "true");
    expect(buttons[0]).not.toHaveAttribute("aria-current");
    // Above the bar, outside it.
    const bar = container.querySelector(".role-jumpbar") as HTMLElement;
    expect(
      group.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(bar.contains(group)).toBe(false);
    // The menu is not in the page at all, so only one choice can be operated.
    expect(screen.queryByTestId("project-role-season-menu")).toBeNull();
    expect(screen.queryByRole("button", { name: /^Spielzeit:/ })).toBeNull();
  });

  it("hides the row of season buttons from the page once the bar sticks, so only the menu can be operated", async () => {
    storeSeasons();
    renderRole(1);

    await screen.findAllByTestId("role-section");

    expect(screen.getByTestId("project-role-season-menu")).toBeInTheDocument();
    expect(
      getComputedStyle(screen.getByTestId("project-role-season-switch"))
        .visibility
    ).toBe("hidden");
  });

  it("shows the row of season buttons while the bar rests", async () => {
    stuck.value = false;
    storeSeasons();
    renderRole(1);

    await screen.findAllByTestId("role-section");

    expect(
      getComputedStyle(screen.getByTestId("project-role-season-switch"))
        .visibility
    ).not.toBe("hidden");
  });

  it("switches the season with a season button and keeps the view", async () => {
    stuck.value = false;
    storeSeasons();
    const { router } = renderRole(1, "?ansicht=liste");

    await screen.findByRole("group", { name: "Spielzeit" });
    await userEvent.click(screen.getByRole("link", { name: "Staffel 2" }));

    expect(router.state.location.pathname).toBe("/projekte/annie/rollen/x/");
    expect(router.state.location.search).toBe("?ansicht=liste&season=2");
    expect(screen.getByRole("link", { name: "Staffel 2" })).toHaveAttribute(
      "aria-current",
      "true"
    );
  });

  it("names the menu button after the season now shown", async () => {
    storeSeasons();
    renderRole(1, "?season=2");

    await screen.findAllByTestId("role-section");

    expect(screen.getByRole("button", { name: "Spielzeit: Staffel 2" })).toBe(
      screen.getByTestId("project-role-season-menu")
    );
  });

  it("puts the season menu in the toolbar when there is no bar and the toolbar sticks", async () => {
    storeOneSection();
    const { container } = renderRole(1);

    await screen.findAllByTestId("role-section");

    expect(container.querySelector(".role-jumpbar")).toBeNull();
    const toolbar = container.querySelector(".role-toolbar") as HTMLElement;
    expect(
      within(toolbar).getByTestId("project-role-season-menu")
    ).toBeInTheDocument();
    expect(
      within(toolbar).getByTestId("project-role-view-toggle")
    ).toBeInTheDocument();
  });

  it("keeps the season menu out of the toolbar while it rests, with the buttons above it", async () => {
    stuck.value = false;
    storeOneSection();
    const { container } = renderRole(1);

    await screen.findAllByTestId("role-section");

    const toolbar = container.querySelector(".role-toolbar") as HTMLElement;
    expect(
      within(toolbar).queryByTestId("project-role-season-menu")
    ).toBeNull();
    expect(
      within(toolbar).getByTestId("project-role-view-toggle")
    ).toBeInTheDocument();
    const group = screen.getByRole("group", { name: "Spielzeit" });
    expect(
      group.compareDocumentPosition(toolbar) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  describe("cards/list switch beside the season buttons", () => {
    // jsdom has no layout: the rectangles are set per element. Buttons end at x=300, the row's content edge is
    // x=800 and the switch is 100 wide, unless a test moves the buttons further right.
    const mockLayout = (lastButtonRight: number) =>
      vi
        .spyOn(Element.prototype, "getBoundingClientRect")
        .mockImplementation(function (this: Element) {
          const classes = this.className?.toString() ?? "";
          const rect = (x: number, width: number, height: number) =>
            ({
              left: x,
              right: x + width,
              width,
              height,
              top: 0,
              bottom: height,
              x,
              y: 0,
              toJSON: () => ({}),
            }) as DOMRect;

          if (classes.includes("season-selection")) {
            return rect(0, 800, 60);
          }
          if (classes.includes("season-option")) {
            return rect(lastButtonRight - 100, 100, 44);
          }
          if (classes.includes("role-view-toggle")) {
            return rect(700, 100, 44);
          }
          return rect(0, 0, 0);
        });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("moves the switch into the line of the season buttons when it fits there", async () => {
      stuck.value = false;
      storeOneSection();
      mockLayout(300);
      const { container } = renderRole(1);

      await screen.findAllByTestId("role-section");

      expect(
        container.querySelector(".project-role.toggle-inline")
      ).not.toBeNull();
    });

    it("keeps the switch in its own row when it does not fit beside the buttons", async () => {
      stuck.value = false;
      storeOneSection();
      mockLayout(750);
      const { container } = renderRole(1);

      await screen.findAllByTestId("role-section");

      expect(container.querySelector(".project-role.toggle-inline")).toBeNull();
    });
  });

  it("shows no season buttons when there is a single season", async () => {
    stuck.value = false;
    storeUnboundSeasons({ 1: season(1) }, 1);
    renderRole(1);

    await screen.findAllByTestId("role-section");

    expect(screen.queryByRole("group", { name: "Spielzeit" })).toBeNull();
  });

  it("keeps the toggle in the toolbar when there is no bar", async () => {
    store({
      roles: {
        1: role({ id: 1, child_ids: [2] }),
        2: role({
          id: 2,
          title: "Annie",
          participants: [{ portrait_ids: [10], cast_ids: [100, 101] }],
        }),
      },
      casts: { 100: cast(100, "Cast C"), 101: cast(101, "Cast D") },
      portraits: { 10: portrait(10, "Person 10") },
    });
    const { container } = renderRole(1);

    await screen.findAllByTestId("role-section");

    expect(screen.queryByRole("navigation", { name: "Abschnitte" })).toBeNull();
    expect(
      container.querySelector(
        ".role-toolbar [data-testid=project-role-view-toggle]"
      )
    ).not.toBeNull();
  });
});

describe("ProjectRole group headings", () => {
  beforeEach(() => {
    projectRolesStoreActions.resetSlice();
    stuck.value = false;
  });

  // A group (shows sub-roles), a role of its own and a group whose title has no page of its own.
  const storeGroups = (): void =>
    store({
      roles: {
        1: role({ id: 1, child_ids: [2, 3, 4] }),
        2: role({
          id: 2,
          title: "Cast",
          url: "/projekte/annie/rollen/cast/",
          child_ids: [5],
        }),
        5: role({
          id: 5,
          title: "Grace",
          url: "/projekte/annie/rollen/cast/grace/",
          participants: [{ portrait_ids: [10], cast_ids: [100] }],
        }),
        3: role({
          id: 3,
          title: "Annie",
          url: "/projekte/annie/rollen/annie/",
          participants: [{ portrait_ids: [11], cast_ids: [100] }],
        }),
        4: role({
          id: 4,
          title: "Ohne Seite",
          url: "",
          child_ids: [6],
        }),
        6: role({
          id: 6,
          title: "Bert",
          participants: [{ portrait_ids: [12], cast_ids: [100] }],
        }),
      },
      casts: { 100: cast(100, "Cast C") },
      portraits: {
        10: portrait(10, "Person 10"),
        11: portrait(11, "Person 11"),
        12: portrait(12, "Person 12"),
      },
    } as unknown as GetProjectRolesResponse);

  const sectionOf = async (title: string): Promise<HTMLElement> => {
    const sections = await screen.findAllByTestId("role-section");
    const section = sections.find(
      (s) => s.querySelector(":scope > .subrole-title")?.textContent === title
    );
    expect(section).toBeDefined();

    return section as HTMLElement;
  };

  const ownMoreButton = (section: HTMLElement): Element | null =>
    section.querySelector(":scope > .subrole-actions");

  it("links the title of a group with a symbol behind it and gives it no button", async () => {
    storeGroups();
    renderRole(1);

    const group = await sectionOf("Cast");
    const heading = within(group).getAllByRole("heading", { level: 2 })[0];
    const link = within(heading).getByRole("link", { name: "Cast" });

    expect(link).toHaveAttribute("href", "/projekte/annie/rollen/cast/");
    // Title and symbol are one link; the symbol follows the text and is hidden from assistive technology.
    const icon = within(link).getByTestId("ArrowForwardIcon");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(
      link.firstChild!.compareDocumentPosition(icon) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(ownMoreButton(group)).toBeNull();
  });

  it("keeps the view in the link of a group title in the list view", async () => {
    storeGroups();
    renderRole(1, "?ansicht=liste");

    const group = await sectionOf("Cast");

    expect(within(group).getByRole("link", { name: "Cast" })).toHaveAttribute(
      "href",
      "/projekte/annie/rollen/cast/?ansicht=liste"
    );
    expect(ownMoreButton(group)).toBeNull();
  });

  it("keeps the more button for a role without sub-roles and does not link its title", async () => {
    storeGroups();
    renderRole(1);

    const role = await sectionOf("Annie");
    const more = ownMoreButton(role) as HTMLElement;

    expect(
      within(more).getByRole("link", { name: "Mehr dazu…" })
    ).toHaveAttribute("href", "/projekte/annie/rollen/annie/");
    expect(role.querySelector(":scope > .subrole-title a")).toBeNull();
    expect(within(role).queryByTestId("ArrowForwardIcon")).toBeNull();
  });

  it("leaves the title of a group without a page of its own plain", async () => {
    storeGroups();
    renderRole(1);

    const group = await sectionOf("Ohne Seite");

    expect(group.querySelector(":scope > .subrole-title a")).toBeNull();
    expect(ownMoreButton(group)).toBeNull();
  });

  it("keeps the more button of the roles inside a group", async () => {
    storeGroups();
    renderRole(1);

    const group = await sectionOf("Cast");

    expect(
      within(group).getByRole("link", { name: "Mehr dazu…" })
    ).toHaveAttribute("href", "/projekte/annie/rollen/cast/grace/");
  });
});
