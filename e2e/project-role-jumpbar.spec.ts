/// <reference lib="dom" />
import { expect, test, type Locator, type Page } from "@playwright/test";

const ROLE_PATH = "/projekte/test-fixture-project/rollen/test-fixture-role-1";

const SECTION_TITLES = ["Alpha", "Beta", "Gamma", "Delta"];
const PORTRAITS_PER_SECTION = 12;

interface RoleMock {
  id: number;
  name: string;
  title: string;
  url: string;
  child_ids: number[];
  participants: {
    cast_ids?: number[];
    portrait_ids: number[];
  }[];
}

/**
 * Serves the real seed role response with the role tree replaced by a page role with four tall sections (two casts
 * each), so the bar has something to follow. Page, project and auth come from the test backend.
 */
const mockSections = async (
  page: Page,
  titles: string[] = SECTION_TITLES,
  withSubRoles = false
) => {
  await page.route("**/api/project-roles/*", async (route) => {
    const response = await route.fetch();
    const body = await response.json();
    const rootId = Number(Object.keys(body.roles)[0]);
    const portraits: Record<number, object> = {};
    const roles: Record<number, RoleMock> = {
      [rootId]: {
        ...body.roles[rootId],
        child_ids: titles.map((_, index) => 920000 + index),
        participants: [],
      },
    };

    for (let index = 0; index < titles.length; index++) {
      const title = titles[index];
      const id = 920000 + index;
      const portraitIds = Array.from(
        { length: PORTRAITS_PER_SECTION },
        (_, n) => 930000 + index * 100 + n
      );
      for (const portraitId of portraitIds) {
        portraits[portraitId] = {
          id: portraitId,
          name: `jump-portrait-${portraitId}`,
          title: `Person ${portraitId}`,
          title_separable: `Person ${portraitId}`,
          first_name: "Person",
          last_name: String(portraitId),
          url: `/jump-portrait-${portraitId}/`,
        };
      }
      const participants = [
        { cast_ids: [910101], portrait_ids: portraitIds.slice(0, 6) },
        { cast_ids: [910100], portrait_ids: portraitIds.slice(6) },
      ];
      // With a sub-role the section keeps its heading in the list; without, it is one row.
      const subId = id + 500000;
      roles[id] = {
        id,
        name: `jump-role-${index}`,
        title,
        url: `${ROLE_PATH}/${index}/`,
        child_ids: withSubRoles ? [subId] : [],
        participants: withSubRoles ? [] : participants,
      };
      if (withSubRoles) {
        roles[subId] = {
          id: subId,
          name: `jump-subrole-${index}`,
          title: `${title} Unterrolle`,
          url: `${ROLE_PATH}/${index}/sub/`,
          child_ids: [],
          participants,
        };
      }
    }

    body.roles = roles;
    body.portraits = portraits;
    body.casts = {
      910100: { id: 910100, title: "Cast Eins" },
      910101: { id: 910101, title: "Cast Zwei" },
    };

    await route.fulfill({ response, json: body });
  });
};

/** Bounding box of an element; fails when it has none. */
const box = async (locator: Locator) => {
  const rect = await locator.boundingBox();
  if (!rect) {
    throw new Error("element has no box");
  }
  return rect;
};

/** Vertical edges of the bar and the header plus the entries marked as current. */
const geometry = async (page: Page) => {
  const bar = await box(page.getByTestId("project-role-jumpbar"));
  const header = await box(page.locator("header"));
  return {
    barTop: bar.y,
    barBottom: bar.y + bar.height,
    headerBottom: header.y + header.height,
    current: (
      await page.locator(".jumpbar-link.current").allTextContents()
    ).join("|"),
  };
};

/** Top edge of the section with the given index, in viewport pixels. */
const sectionTop = async (page: Page, index: number) =>
  (await box(page.getByTestId("role-section").nth(index))).y;

/** Scrolls the page instantly so the middle of the section is at the top of the viewport. */
const scrollToMiddleOf = (page: Page, index: number) =>
  page
    .getByTestId("role-section")
    .nth(index)
    .evaluate((el) => {
      const win = el.ownerDocument.defaultView!;
      const top = el.getBoundingClientRect().top + win.scrollY;
      win.scrollTo({ top: top + el.clientHeight / 2, behavior: "instant" });
    });

test.describe("role page jump bar", () => {
  test.beforeEach(async ({ page }) => {
    await mockSections(page);
    await page.goto(ROLE_PATH);
    await expect(page.getByTestId("project-role-jumpbar")).toBeVisible();
    await expect(page.getByTestId("role-section")).toHaveCount(
      SECTION_TITLES.length
    );
  });

  test("lists the sections and starts on the first", async ({ page }) => {
    await expect(page.locator(".jumpbar-link")).toHaveText(SECTION_TITLES);
    await expect(page.locator(".jumpbar-link.current")).toHaveText("Alpha");
  });

  test("stays below the header and marks the section being read", async ({
    page,
  }) => {
    // The middle of the second section.
    await scrollToMiddleOf(page, 1);

    await expect.poll(async () => (await geometry(page)).current).toBe("Beta");

    const { barTop, headerBottom } = await geometry(page);
    expect(Math.abs(barTop - headerBottom)).toBeLessThanOrEqual(1);

    await scrollToMiddleOf(page, 2);

    await expect.poll(async () => (await geometry(page)).current).toBe("Gamma");
  });

  test("jumps to the tapped section and lands it below the bar", async ({
    page,
  }) => {
    await page.getByRole("link", { name: "Gamma" }).click();

    // The scroll animation runs for a moment; the section settles right below the bar.
    await expect
      .poll(async () => {
        const { barBottom } = await geometry(page);
        const top = await sectionTop(page, 2);
        return top - barBottom;
      })
      .toBeGreaterThanOrEqual(0);

    await expect
      .poll(async () => {
        const { barBottom } = await geometry(page);
        const top = await sectionTop(page, 2);
        return Math.abs(top - barBottom - 12) <= 2;
      })
      .toBe(true);

    expect((await geometry(page)).current).toBe("Gamma");
  });

  test("jumps without scroll animation when reduced motion is set", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.getByRole("link", { name: "Delta" }).click();

    // No animation: the section is in place right after the click.
    const { barBottom } = await geometry(page);
    expect(
      Math.abs((await sectionTop(page, 3)) - barBottom - 12)
    ).toBeLessThanOrEqual(2);
  });
});

test.describe("role page jump bar with many entries", () => {
  const MANY_TITLES = Array.from(
    { length: 24 },
    (_, index) => `Abteilung Nummer ${index + 1}`
  );

  for (const viewport of [
    { width: 1280, height: 900 },
    { width: 375, height: 800 },
  ]) {
    test(`stays within the content column and keeps the switch visible at ${viewport.width}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await mockSections(page, MANY_TITLES);
      await page.goto(ROLE_PATH);
      await expect(page.getByTestId("project-role-jumpbar")).toBeVisible();
      await expect(page.getByTestId("role-section")).toHaveCount(
        MANY_TITLES.length
      );

      const bar = await box(page.getByTestId("project-role-jumpbar"));
      const column = await box(page.getByTestId("project-role"));
      const toggle = await box(page.locator(".role-view-toggle").first());
      const nav = await page.locator(".jumpbar-nav").evaluate((el) => ({
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
      }));

      expect(bar.width).toBeLessThanOrEqual(viewport.width);
      expect(bar.width).toBeLessThanOrEqual(column.width + 1);
      expect(column.width).toBeLessThanOrEqual(viewport.width);
      expect(toggle.x + toggle.width).toBeLessThanOrEqual(viewport.width);
      // The entries scroll inside the bar and a fade hints at the rest.
      expect(nav.scrollWidth).toBeGreaterThan(nav.clientWidth);
      await expect(page.locator(".jumpbar-nav")).toHaveClass(/fade-end/);
      await expect(page.locator(".jumpbar-nav")).not.toHaveClass(/fade-start/);
    });

    test(`keeps the entry of the section being read in view at ${viewport.width}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await mockSections(page, MANY_TITLES);
      await page.goto(ROLE_PATH);
      await expect(page.getByTestId("role-section")).toHaveCount(
        MANY_TITLES.length
      );

      await scrollToMiddleOf(page, MANY_TITLES.length - 2);
      await expect(page.locator(".jumpbar-link.current")).toHaveText(
        MANY_TITLES[MANY_TITLES.length - 2]
      );

      await expect
        .poll(async () => {
          const link = await box(page.locator(".jumpbar-link.current"));
          const nav = await box(page.locator(".jumpbar-nav"));
          return (
            link.x >= nav.x - 1 && link.x + link.width <= nav.x + nav.width + 1
          );
        })
        .toBe(true);
    });
  }
});

test.describe("switching between cards and list", () => {
  const switchToList = (page: Page) =>
    page.locator(".role-view-toggle button").nth(1).click();

  /** Bottom edge of the fixed header in viewport pixels. */
  const headerBottom = async (page: Page) => {
    const header = await box(page.locator("header"));
    return header.y + header.height;
  };

  for (const viewport of [
    { width: 1280, height: 900 },
    { width: 375, height: 800 },
  ]) {
    test.describe(`at ${viewport.width}px`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize(viewport);
      });

      test("with a jump bar: scrolls up only until the bar stands below the header", async ({
        page,
      }) => {
        await mockSections(page, SECTION_TITLES, true);
        await page.goto(ROLE_PATH);
        await expect(page.getByTestId("role-section")).toHaveCount(
          SECTION_TITLES.length
        );
        await scrollToMiddleOf(page, 2);
        const before = await page.evaluate(() => window.scrollY);
        expect(before).toBeGreaterThan(500);

        await switchToList(page);
        await expect(page).toHaveURL(/ansicht=liste/);
        await expect(
          page.getByTestId("project-role-list").first()
        ).toBeVisible();

        const bar = await box(page.getByTestId("project-role-jumpbar"));
        const scrollY = await page.evaluate(() => window.scrollY);

        expect(
          Math.abs(bar.y - (await headerBottom(page)))
        ).toBeLessThanOrEqual(2);
        // Not all the way up: the title image stays out of sight.
        expect(scrollY).toBeGreaterThan(100);
        expect(scrollY).toBeLessThan(before);
      });

      test("keeps the position when the switch is still below the top of the screen", async ({
        page,
      }) => {
        await mockSections(page, SECTION_TITLES, true);
        await page.goto(ROLE_PATH);
        await expect(page.getByTestId("role-section")).toHaveCount(
          SECTION_TITLES.length
        );
        await page.evaluate(() =>
          window.scrollTo({ top: 40, behavior: "instant" })
        );

        await switchToList(page);
        await expect(page).toHaveURL(/ansicht=liste/);

        expect(await page.evaluate(() => window.scrollY)).toBe(40);
      });

      test("without a jump bar: the toolbar is visible and the page stays where it is", async ({
        page,
      }) => {
        // The toolbar does not stick, so it can only be clicked while it is on screen, below the header: there is
        // nothing to scroll up to.
        await mockSections(page, ["Solo"]);
        await page.goto(ROLE_PATH);
        await expect(page.locator(".role-toolbar")).toBeVisible();
        await page.waitForLoadState("networkidle");
        await page.evaluate(() => {
          const top =
            document.querySelector(".role-toolbar")!.getBoundingClientRect()
              .top + window.scrollY;
          window.scrollTo({ top: top - 250, behavior: "instant" });
        });
        const before = await page.evaluate(() => window.scrollY);

        await switchToList(page);
        await expect(page).toHaveURL(/ansicht=liste/);

        expect(await page.evaluate(() => window.scrollY)).toBe(before);
      });
    });
  }
});

test.describe("list view of one-row sections", () => {
  test("merges sections that are one row each into one list without headings and bar", async ({
    page,
  }) => {
    await mockSections(page);
    await page.goto(`${ROLE_PATH}/?ansicht=liste`);

    await expect(page.getByTestId("role-list-rows")).toHaveCount(1);
    await expect(
      page.getByTestId("role-list-rows").getByTestId("project-role-list-row")
    ).toHaveCount(SECTION_TITLES.length);
    await expect(page.getByTestId("role-section")).toHaveCount(0);
    await expect(page.getByTestId("project-role-jumpbar")).toHaveCount(0);
    await expect(page.locator(".role-toolbar")).toBeVisible();
  });

  test("keeps one heading per section in the cards view", async ({ page }) => {
    await mockSections(page);
    await page.goto(ROLE_PATH);

    await expect(page.getByTestId("role-section")).toHaveCount(
      SECTION_TITLES.length
    );
    await expect(page.getByTestId("role-list-rows")).toHaveCount(0);
  });
});

test.describe("switch between bar and toolbar", () => {
  for (const viewport of [
    { width: 1280, height: 900 },
    { width: 375, height: 800 },
  ]) {
    test.describe(`at ${viewport.width}px`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize(viewport);
        // Sections of one row each: the list has a toolbar, the cards a bar.
        await mockSections(page);
      });

      const headerBottom = async (page: Page) => {
        const header = await box(page.locator("header"));
        return header.y + header.height;
      };

      test("cards to list: the toolbar stands below the header when the page was further down", async ({
        page,
      }) => {
        await page.goto(ROLE_PATH);
        await expect(page.getByTestId("project-role-jumpbar")).toBeVisible();
        await page.waitForLoadState("networkidle");
        await scrollToMiddleOf(page, 2);
        const before = await page.evaluate(() => window.scrollY);

        await page.locator(".role-view-toggle button").nth(1).click();
        await expect(page).toHaveURL(/ansicht=liste/);
        await expect(page.locator(".role-toolbar")).toBeVisible();
        await expect(page.getByTestId("project-role-jumpbar")).toHaveCount(0);

        await expect
          .poll(async () => {
            const toolbar = await box(page.locator(".role-toolbar"));
            return Math.abs(toolbar.y - (await headerBottom(page)));
          })
          .toBeLessThanOrEqual(2);
        expect(await page.evaluate(() => window.scrollY)).toBeLessThan(before);
      });

      test("list to cards: the bar stands below the header when the page was further down", async ({
        page,
      }) => {
        await page.goto(`${ROLE_PATH}/?ansicht=liste`);
        await expect(page.locator(".role-toolbar")).toBeVisible();
        await page.waitForLoadState("networkidle");
        // The toolbar does not stick: go a little further down than where the switch would stand below the header.
        await page.evaluate(() => {
          const toolbar = document.querySelector(".role-toolbar")!;
          const header = document.querySelector("header")!;
          const top = toolbar.getBoundingClientRect().top + window.scrollY;
          const headerHeight = header.getBoundingClientRect().bottom;
          window.scrollTo({
            top: top - headerHeight + 60,
            behavior: "instant",
          });
        });

        // Pressed through the DOM: at this position the header covers the button.
        await page
          .locator(".role-view-toggle button")
          .nth(0)
          .evaluate((button) => (button as HTMLButtonElement).click());
        await expect(page).not.toHaveURL(/ansicht=liste/);
        await expect(page.getByTestId("project-role-jumpbar")).toBeVisible();

        await expect
          .poll(async () => {
            const bar = await box(page.getByTestId("project-role-jumpbar"));
            return Math.abs(bar.y - (await headerBottom(page)));
          })
          .toBeLessThanOrEqual(2);
      });
    });
  }
});
