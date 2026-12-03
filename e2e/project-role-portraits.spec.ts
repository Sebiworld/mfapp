import { expect, test, type Page } from "@playwright/test";

const ROLE_PATH = "/projekte/test-fixture-project/rollen/test-fixture-role-1";

const PORTRAIT_TITLES = [
  "Al Li",
  "Maximilian Bartholomäus Hohenzollern-Sigmaringen",
  "Jo Ann Wiesenthalerstrasse",
  "Ruth Zimmermann-Oberndorfer",
  "Ed",
  "Katharina Elisabeth Johanna von Hohenlohe-Langenburg",
];

interface PortraitMock {
  id: number;
  name: string;
  title: string;
  title_separable: string;
  first_name: string;
  last_name: string;
  url: string;
}

/** Portrait mocks with fixed titles, keyed by id. */
const buildPortraits = (): Record<number, PortraitMock> =>
  Object.fromEntries(
    PORTRAIT_TITLES.map((title, index) => {
      const id = 910000 + index;
      return [
        id,
        {
          id,
          name: `layout-portrait-${index}`,
          title,
          title_separable: title,
          first_name: title.split(" ")[0],
          last_name: title.split(" ").slice(1).join(" "),
          url: `/layout-portrait-${index}/`,
        },
      ];
    })
  );

/**
 * Serves the real seed role response with the portraits and participants replaced, so the layout is measured on
 * portraits whose names differ strongly in length. Everything else (page, project, auth) comes from the test backend.
 */
const mockRolePortraits = async (page: Page, withCasts: boolean) => {
  await page.route("**/api/project-roles/*", async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    const portraits = buildPortraits();
    const portraitIds = Object.keys(portraits).map(Number);
    const roleId = Object.keys(body.roles)[0];

    body.portraits = portraits;
    if (withCasts) {
      body.casts = {
        910100: { id: 910100, title: "Cast Eins" },
        910101: { id: 910101, title: "Cast Zwei" },
      };
      body.roles[roleId].participants = [
        { cast_ids: [910100], portrait_ids: portraitIds.slice(0, 3) },
        { cast_ids: [910101], portrait_ids: portraitIds.slice(3) },
      ];
    } else {
      body.roles[roleId].participants = [{ portrait_ids: portraitIds }];
    }

    await route.fulfill({ response, json: body });
  });
};

/** Widths of every card and of its image box, for the tile uniformity checks. */
const measureTiles = (page: Page) =>
  page.getByTestId("project-role-portrait").evaluateAll((cards) =>
    cards.map((card) => {
      const image = card
        .querySelector(".aspect-ratio")!
        .getBoundingClientRect();
      return {
        card: card.getBoundingClientRect().width,
        width: image.width,
        height: image.height,
      };
    })
  );

/** Expects `minimum` tiles with the same card width and the same image size. */
const expectUniformTiles = async (page: Page, minimum: number) => {
  await expect(page.getByTestId("project-role-portrait")).toHaveCount(minimum);
  // The tiles are measured once the layout has settled (fonts, lazy images).
  await page.waitForTimeout(500);
  const tiles = await measureTiles(page);
  const summary = JSON.stringify(
    tiles.map((t) => ({
      card: +t.card.toFixed(1),
      w: +t.width.toFixed(1),
      h: +t.height.toFixed(1),
    }))
  );

  for (const tile of tiles) {
    expect(
      Math.abs(tile.width - tile.card),
      `image width = card width: ${summary}`
    ).toBeLessThanOrEqual(1);
    expect(
      Math.abs(tile.height - tiles[0].height),
      `equal image heights: ${summary}`
    ).toBeLessThanOrEqual(1);
    expect(
      Math.abs(tile.width - tiles[0].width),
      `equal image widths: ${summary}`
    ).toBeLessThanOrEqual(1);
  }
};

test.describe("portrait cards share one image size", () => {
  test("flat grid", async ({ page }) => {
    await mockRolePortraits(page, false);
    await page.goto(ROLE_PATH);
    await expect(page.getByTestId("project-role-cast-columns")).toHaveCount(0);
    await expectUniformTiles(page, PORTRAIT_TITLES.length);
  });

  test("cast columns", async ({ page }) => {
    await mockRolePortraits(page, true);
    await page.goto(ROLE_PATH);
    await expect(page.getByTestId("project-role-cast")).toHaveCount(2);
    await expectUniformTiles(page, PORTRAIT_TITLES.length);
  });
});
