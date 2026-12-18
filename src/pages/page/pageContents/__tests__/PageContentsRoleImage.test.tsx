import { beforeEach, describe, expect, it, vi } from "vitest";
import { render as renderRaw, screen } from "@testing-library/react";
import { ReactElement } from "react";
import { THEME_ID, ThemeProvider } from "@mui/material/styles";
import { mfTheme } from "@styles/theme/mfTheme";
import { PageDtoVariant } from "@models/page/page-dto-variant.model";
import { ProjectRoleDto } from "@models/project-role/project-role-dto.model";
import { projectRolesStoreActions } from "@src/store/projectRoles/projectRoles.actions";
import { PageContents } from "../PageContents";
import "@utils/i18n/i18n";

vi.mock("@components/lazyPicture/LazyPicture", () => ({
  LazyPicture: ({ image }: { image?: { basename?: string } }) => (
    <img data-testid="lazy-picture" alt="" src={`/files/${image?.basename}`} />
  ),
}));
vi.mock("../../templateContents/projectRole/ProjectRole", () => ({
  ProjectRole: () => <div data-testid="project-role" />,
}));
vi.mock("@components/contentBlocks/ContentBlocks", () => ({
  ContentBlocks: () => null,
}));

const render = (element: ReactElement): void => {
  renderRaw(
    <ThemeProvider theme={{ [THEME_ID]: mfTheme }} noSsr defaultMode="light">
      {element}
    </ThemeProvider>
  );
};

const rolePage = (templateName = "project_role"): PageDtoVariant =>
  ({
    id: 5,
    title: "Kulissenbau",
    template: { id: 1, name: templateName, label: "x" },
  }) as unknown as PageDtoVariant;

const storeRole = (fields: Record<string, unknown>): void => {
  projectRolesStoreActions.setProjectRoles(0, {
    roles: { 5: { id: 5, name: "r", ...fields } as unknown as ProjectRoleDto },
    casts: {},
    portraits: {},
    seasons: {},
  } as never);
};

const IMAGE = { basename: "team.png", width: 800, height: 326 };

/** Lists the blocks of the main area in order. */
const order = (): string[] =>
  Array.from(screen.getByTestId("page-contents").children).map(
    (child) => child.getAttribute("data-testid") ?? child.className
  );

describe("PageContents group image of a team page", () => {
  beforeEach(() => {
    projectRolesStoreActions.resetSlice();
  });

  it("puts the group image above the title box", async () => {
    storeRole({ display: "group_image", main_image: IMAGE });
    render(<PageContents page={rolePage()} />);

    const box = await screen.findByTestId("role-group-image");

    expect(order()[0]).toBe("role-group-image");
    expect(box.querySelector("img")).toHaveAttribute("src", "/files/team.png");
    expect(box.querySelector(".group-placeholder")).toBeNull();
    expect(
      box.compareDocumentPosition(screen.getByText("Kulissenbau")) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it("reserves the final size from the image dimensions", async () => {
    storeRole({
      display: "group_image",
      main_image: { basename: "round.png", width: 800, height: 800 },
    });
    render(<PageContents page={rolePage()} />);

    const sized = (await screen.findByTestId("role-group-image"))
      .firstElementChild as HTMLElement;

    // Limited by the height of 320 px, shape kept.
    expect(sized.style.width).toBe("320px");
    expect(sized.style.aspectRatio).toBe("800 / 800");
  });

  it("does not enlarge a small image", async () => {
    storeRole({
      display: "group_image",
      main_image: { basename: "s.png", width: 200, height: 100 },
    });
    render(<PageContents page={rolePage()} />);

    const sized = (await screen.findByTestId("role-group-image"))
      .firstElementChild as HTMLElement;

    expect(sized.style.width).toBe("200px");
  });

  it("shows the placeholder of the team in a fixed box without a main image", async () => {
    storeRole({ display: "group_image" });
    render(<PageContents page={rolePage()} />);

    const box = await screen.findByTestId("role-group-image");
    const sized = box.firstElementChild as HTMLElement;
    const img = box.querySelector("img") as HTMLImageElement;

    // Id 5 -> second placeholder; 1500 x 650 limited by the group image size (560 wide).
    expect(img.getAttribute("src")).toBe(
      "/img/portrait-group/portrait-placeholder-group-2.jpg"
    );
    expect(img).toHaveAttribute("alt", "");
    expect(sized.style.width).toBe("560px");
    expect(sized.style.aspectRatio).toBe("1500 / 650");
    expect(order()[0]).toBe("role-group-image");
  });

  it("treats an empty image list as no image", async () => {
    storeRole({ display: "group_image", main_image: [] });
    render(<PageContents page={rolePage()} />);

    const img = (await screen.findByTestId("role-group-image")).querySelector(
      "img"
    );

    expect(img?.getAttribute("src")).toMatch(/portrait-placeholder-group-/);
  });
});

describe("PageContents group image on other pages", () => {
  beforeEach(() => {
    projectRolesStoreActions.resetSlice();
  });

  it("stays away for another display value", () => {
    storeRole({ display: "portraits", main_image: IMAGE });
    render(<PageContents page={rolePage()} />);

    expect(screen.queryByTestId("role-group-image")).toBeNull();
  });

  it("stays away on a page that is not a role page", () => {
    storeRole({ display: "group_image", main_image: IMAGE });
    render(<PageContents page={rolePage("default")} />);

    expect(screen.queryByTestId("role-group-image")).toBeNull();
  });
});
