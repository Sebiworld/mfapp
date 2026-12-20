import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import userEvent from "@testing-library/user-event";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { isShownContentPublic } from "@src/context/appContext/linkTracking";
import { THEME_ID, ThemeProvider } from "@mui/material/styles";
import { mfTheme } from "@styles/theme/mfTheme";
import { PerformanceDetailDto } from "@models/utility-types/performance-detail-dto.model";
import { ProjectRoleDto } from "@models/project-role/project-role-dto.model";
import { useGlobalStore } from "@src/store/global.store";
import { projectRolesStoreActions } from "@src/store/projectRoles/projectRoles.actions";
import { Suspense } from "react";
import { CatchAllPage } from "@src/routing/CatchAllPage";
import { performancePageStyles } from "../performancePage.styles";
import { nextPerformanceCardStyles } from "@components/nextPerformanceCard/nextPerformanceCard.styles";
import { clearProjectDetailsPrefetch } from "@api/prefetch/projectDetailsPrefetch";
import { getOwnTabSession } from "@src/store/tabSession/tabSession";
import "@utils/i18n/i18n";

// Runs before the imports so all date formatters are created under a non-Berlin process zone.
vi.hoisted(() => {
  vi.stubEnv("TZ", "America/Los_Angeles");
});

const loadPerformance = vi.fn();
vi.mock("@api/hooks/usePerformancesApi", () => ({
  usePerformancesApi: () => ({ loadPerformance }),
}));
const loadProjectDetails = vi.fn();
vi.mock("@api/hooks/useProjectsApi", () => ({
  useProjectsApi: () => ({ loadProjectDetails }),
}));
const trackPageView = vi.fn();
vi.mock("@src/context/appContext/useAppContext", () => ({
  useAppContext: () => ({ matomoInstance: { trackPageView } }),
}));
vi.mock("@pages/page/Page", () => ({
  Page: () => <div data-testid="generic-page" />,
}));

// 2026-10-10T17:30:00Z = 19:30 in Berlin (CEST)
const START = Date.UTC(2026, 9, 10, 17, 30, 0) / 1000;
const END = START + 9000;

// Cast: the page reads only the fields set here.
const role = (
  fields: Partial<ProjectRoleDto> & { id: number }
): ProjectRoleDto =>
  ({
    name: `r${fields.id}`,
    url: `/r/${fields.id}/`,
    title: `Role ${fields.id}`,
    template: { id: 1, name: "project_role", label: "Rolle" },
    participants: [],
    child_ids: [],
    ...fields,
  }) as ProjectRoleDto;

const portrait = (id: number, title: string) => ({
  id,
  name: `p${id}`,
  title,
  title_separable: title,
});

const performance = (
  fields: Partial<PerformanceDetailDto> = {}
): PerformanceDetailDto => ({
  id: 7,
  title: "Abendvorstellung",
  timestamp: START,
  timestamp_until: END,
  admission_minutes: 60,
  hall_admission_minutes: 30,
  ticket_url: "https://tickets.example/7",
  description: null,
  visitor_info: null,
  event: { id: 3, title: "Premiere" },
  project: { id: 1, title: "Annie", url: "/projekte/annie/" },
  seasons: [],
  casts: [
    { id: 100, title: "Cast A" },
    { id: 101, title: "Cast B" },
  ],
  categories: [],
  location: {
    id: 5,
    title: "Stadthalle",
    address: "<strong>Stadthalle</strong><br />Hauptstraße 1",
    lat: null,
    lng: null,
    directions: null,
    accessibility_info: null,
  },
  roles: {
    roles: [] as unknown as PerformanceDetailDto["roles"]["roles"],
    seasons: [] as unknown as PerformanceDetailDto["roles"]["seasons"],
    casts: [] as unknown as PerformanceDetailDto["roles"]["casts"],
    portraits: [] as unknown as PerformanceDetailDto["roles"]["portraits"],
    child_ids: [],
  },
  hash: "h",
  ...fields,
});

const withDirections = (
  fields: Partial<NonNullable<PerformanceDetailDto["location"]>> = {}
): NonNullable<PerformanceDetailDto["location"]> => ({
  id: 5,
  title: "Stadthalle",
  address: "Hauptstraße 1",
  lat: null,
  lng: null,
  directions: "<h3>Parken</h3><ul><li>Am Sandberg</li></ul>",
  accessibility_info: null,
  ...fields,
});

const rolesFor = (list: ProjectRoleDto[]): PerformanceDetailDto["roles"] => ({
  roles: Object.fromEntries([
    [
      1,
      role({
        id: 1,
        template: { id: 2, name: "project_roles_container", label: "C" },
        participants: undefined,
        child_ids: [10],
      }),
    ],
    [10, role({ id: 10, title: "Group", child_ids: list.map((r) => r.id) })],
    ...list.map((r) => [r.id, r]),
  ]),
  seasons: [] as unknown as PerformanceDetailDto["roles"]["seasons"],
  casts: {
    100: { id: 100, name: "m", title: "Cast A", url: "" },
    101: { id: 101, name: "c", title: "Cast B", url: "" },
  },
  portraits: {
    1: portrait(1, "Anna A"),
    2: portrait(2, "Berta B"),
    3: portrait(3, "Clara C"),
  },
  child_ids: [],
});

const renderPage = (path = "/projekte/annie/vorstellungen/7") => {
  const router = createMemoryRouter(
    [
      {
        // The app's catch-all route, which picks the performance page by path.
        path: "*",
        element: (
          <ThemeProvider
            theme={{ [THEME_ID]: mfTheme }}
            noSsr
            defaultMode="light"
          >
            <Suspense fallback={null}>
              <CatchAllPage />
            </Suspense>
          </ThemeProvider>
        ),
      },
    ],
    { initialEntries: [path] }
  );

  return Object.assign(render(<RouterProvider router={router} />), { router });
};

const show = async (data: PerformanceDetailDto | Error) => {
  loadPerformance.mockResolvedValue(data);
  renderPage();
  if (data instanceof Error) {
    await screen.findByText("Seite nicht gefunden (404)");
  } else {
    await screen.findByTestId("performance-content");
  }
};

const showWithContainer = async (data: PerformanceDetailDto) => {
  await show(data);

  return { container: document.body };
};

const header = (): HTMLElement =>
  screen
    .getByTestId("performance-content")
    .querySelector("header") as HTMLElement;

const nowAt = (seconds: number, offsetMs = 0): void => {
  vi.setSystemTime(seconds * 1000 + offsetMs);
};

describe("PerformancePage", () => {
  // The route loads the page lazily; loading it once up front keeps the first test within the query timeouts.
  beforeAll(async () => {
    await import("../PerformancePage");
  });

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    nowAt(START, -86_400_000);
    projectRolesStoreActions.resetSlice();
    clearProjectDetailsPrefetch();
    loadProjectDetails.mockReset();
    loadProjectDetails.mockResolvedValue(true);
  });

  afterEach(() => {
    // @ts-expect-error jsdom provides no matchMedia; restore that state.
    delete window.matchMedia;
    vi.useRealTimers();
  });

  describe("tracking", () => {
    beforeEach(() => {
      trackPageView.mockReset();
    });

    it("tracks a performance the public may see", async () => {
      await show(performance({ is_public: true }));

      await waitFor(() => expect(trackPageView).toHaveBeenCalledTimes(1));
      expect(isShownContentPublic()).toBe(true);
    });

    it("does not track a performance only signed-in members may see", async () => {
      await show(performance({ is_public: false }));
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(trackPageView).not.toHaveBeenCalled();
      expect(isShownContentPublic()).toBe(false);
    });

    it("does not track an answer without the public flag", async () => {
      await show(performance());
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(trackPageView).not.toHaveBeenCalled();
      expect(isShownContentPublic()).toBe(false);
    });

    it("does not count the next performance as public until its own answer says so", async () => {
      loadPerformance.mockResolvedValueOnce(performance({ is_public: true }));
      const { router } = renderPage();
      await screen.findByTestId("performance-content");
      await waitFor(() => expect(isShownContentPublic()).toBe(true));

      let answer: (data: PerformanceDetailDto) => void = () => undefined;
      loadPerformance.mockImplementationOnce(
        () =>
          new Promise<PerformanceDetailDto>((resolve) => {
            answer = resolve;
          })
      );
      await act(async () => {
        await router.navigate("/projekte/annie/vorstellungen/8");
      });

      expect(loadPerformance).toHaveBeenLastCalledWith(8);
      expect(isShownContentPublic()).toBe(false);

      await act(async () => {
        answer(
          performance({
            id: 8,
            event: { id: 4, title: "Geheimvorstellung" },
            is_public: false,
          })
        );
      });
      await waitFor(() =>
        expect(header()).toHaveTextContent("Geheimvorstellung")
      );

      expect(isShownContentPublic()).toBe(false);
    });
  });

  describe("loading", () => {
    it("keeps the footer below the first screen until the performance is shown", async () => {
      let resolvePerformance: (data: PerformanceDetailDto) => void = () =>
        undefined;
      loadPerformance.mockReturnValue(
        new Promise<PerformanceDetailDto>((resolve) => {
          resolvePerformance = resolve;
        })
      );

      renderPage();

      const frame = await screen.findByTestId("performance-page");
      expect(frame).toHaveClass("is-awaiting-content");
      expect(getComputedStyle(frame).minHeight).toBe("calc(100vh + 6vw)");

      resolvePerformance(performance());
      await screen.findByTestId("performance-content");
      expect(screen.getByTestId("performance-page")).not.toHaveClass(
        "is-awaiting-content"
      );
    });

    it("shows the performance together with the project data, so the sidebar does not push it down", async () => {
      let resolveDetails: (data: true) => void = () => undefined;
      loadProjectDetails.mockReturnValue(
        new Promise<true>((resolve) => {
          resolveDetails = resolve;
        })
      );
      loadPerformance.mockResolvedValue(performance());

      renderPage();

      await waitFor(() => {
        expect(loadProjectDetails).toHaveBeenCalledWith(1);
      });
      expect(screen.queryByTestId("performance-content")).toBeNull();

      resolveDetails(true);
      await screen.findByTestId("performance-content");
    });
  });

  describe("upcoming performance", () => {
    it("shows title, Berlin start, casts, ticket button, admission and duration", async () => {
      await show(performance());

      const heading = screen.getByRole("heading", { level: 1, name: "Annie" });

      expect(within(heading).getByRole("link")).toHaveAttribute(
        "href",
        "/projekte/annie/"
      );
      expect(screen.getByTestId("performance-subtitle")).toHaveTextContent(
        /^Premiere · Abendvorstellung$/
      );
      expect(
        screen.getByText(
          "Samstag, 10.10.2026 - 19:30 Uhr (Dauer ca. 2,5 Stunden)"
        )
      ).toBeInTheDocument();
      expect(screen.getByText("Cast A")).toBeInTheDocument();
      expect(screen.getByTestId("ticket-button")).toHaveAttribute(
        "href",
        "https://tickets.example/7"
      );

      const facts = screen.getByTestId("visit-facts");
      const rows = Array.from(facts.querySelectorAll(".visit-fact")).map(
        (row) => [
          row.querySelector("dt")?.textContent,
          row.querySelector("dd")?.textContent,
        ]
      );
      expect(rows).toEqual([
        ["Einlass ins Foyer", "18:30\u00a0Uhr"],
        ["Einlass in den Saal", "19:00\u00a0Uhr"],
      ]);
      expect(within(facts).queryByText("Dauer")).not.toBeInTheDocument();
      expect(screen.queryByTestId("past-notice")).not.toBeInTheDocument();
    });

    it("shows one admission line when foyer and hall open at the same time", async () => {
      await show(
        performance({ admission_minutes: 60, hall_admission_minutes: 60 })
      );

      const rows = Array.from(
        screen.getByTestId("visit-facts").querySelectorAll(".visit-fact")
      ).map((row) => [
        row.querySelector("dt")?.textContent,
        row.querySelector("dd")?.textContent,
      ]);
      expect(rows).toEqual([["Einlass", "18:30\u00a0Uhr"]]);
    });

    it("shows no admission line with foyer 0 and hall null", async () => {
      await show(
        performance({ admission_minutes: 0, hall_admission_minutes: null })
      );

      expect(screen.queryByTestId("visit-facts")).not.toBeInTheDocument();
      expect(screen.queryByText(/Einlass/)).not.toBeInTheDocument();
    });

    it.each([
      ["only the foyer is set", { hall_admission_minutes: null }, "18:30"],
      ["only the hall is set", { admission_minutes: null }, "19:00"],
      [
        "the hall is 0 and the foyer 60",
        { admission_minutes: 60, hall_admission_minutes: 0 },
        "18:30",
      ],
      [
        "the hall opens earlier than the foyer",
        { admission_minutes: 30, hall_admission_minutes: 45 },
        "18:45",
      ],
    ] as const)(
      "shows one admission line when %s",
      async (_case, fields, time) => {
        await show(performance(fields));

        const rows = Array.from(
          screen.getByTestId("visit-facts").querySelectorAll(".visit-fact")
        ).map((row) => [
          row.querySelector("dt")?.textContent,
          row.querySelector("dd")?.textContent,
        ]);
        expect(rows).toEqual([["Einlass", `${time}\u00a0Uhr`]]);
      }
    );

    it("shows Berlin times although the process runs in another time zone", async () => {
      // Proves the zone switch took effect.
      expect(new Date(START * 1000).getHours()).toBe(10);

      await show(performance());

      expect(
        screen.getByText(/^Samstag, 10\.10\.2026 - 19:30 Uhr/)
      ).toBeInTheDocument();
      expect(screen.getByText("18:30 Uhr")).toBeInTheDocument();
    });

    it("omits the ticket button without ticket_url", async () => {
      await show(performance({ ticket_url: null }));

      expect(screen.queryByTestId("ticket-button")).not.toBeInTheDocument();
    });
  });

  describe("search metadata", () => {
    const eventJson = (): Record<string, unknown> | null => {
      const script = [
        ...document.querySelectorAll('script[type="application/ld+json"]'),
      ].find((element) => element.textContent?.includes('"Event"'));

      return script ? JSON.parse(script.textContent ?? "") : null;
    };

    it("renders the event and takes title and canonical from seo", async () => {
      await show(
        performance({
          seo: {
            title: "Abendvorstellung – Annie | Musical-Fabrik e.V.",
            canonical:
              "https://www.example.test/projekte/annie/vorstellungen/7/",
            noindex: true,
          },
        })
      );

      expect(eventJson()).toMatchObject({
        "@type": "Event",
        name: "Abendvorstellung – Annie",
        startDate: "2026-10-10T19:30:00+02:00",
        endDate: "2026-10-10T22:00:00+02:00",
      });
      expect(document.title).toBe(
        "Abendvorstellung – Annie | Musical-Fabrik e.V."
      );
      expect(
        document.head.querySelector('link[rel="canonical"]')
      ).toHaveAttribute(
        "href",
        "https://www.example.test/projekte/annie/vorstellungen/7/"
      );
      expect(
        document.head.querySelector('meta[name="robots"]')
      ).toHaveAttribute("content", "noindex");
    });

    it("renders no event without a start", async () => {
      await show(performance({ timestamp: null }));

      expect(eventJson()).toBeNull();
    });
  });

  describe("without a start", () => {
    it("shows no date, admission or duration, keeps the ticket button and shows no notice", async () => {
      nowAt(END, 86_400_000);
      const { container } = await showWithContainer(
        performance({ timestamp: null })
      );

      expect(container.textContent).not.toContain("1970");
      expect(document.querySelector(".performance-date")).toBeNull();
      expect(screen.queryByTestId("visit-facts")).not.toBeInTheDocument();
      expect(screen.getByTestId("ticket-button")).toBeInTheDocument();
      expect(screen.queryByTestId("past-notice")).not.toBeInTheDocument();
    });

    it("shows no ticket button without ticket_url", async () => {
      await show(performance({ timestamp: null, ticket_url: null }));

      expect(screen.queryByTestId("ticket-button")).not.toBeInTheDocument();
    });
  });

  describe("past performance", () => {
    it("drops the ticket button at the start but shows no notice before the end", async () => {
      nowAt(START);
      await show(performance());

      expect(screen.queryByTestId("ticket-button")).not.toBeInTheDocument();
      expect(screen.queryByTestId("past-notice")).not.toBeInTheDocument();
    });

    it("keeps the ticket button one millisecond before the start", async () => {
      nowAt(START, -1);
      await show(performance());

      expect(screen.getByTestId("ticket-button")).toBeInTheDocument();
    });

    it("shows the notice exactly at the end", async () => {
      nowAt(END);
      await show(performance());

      expect(screen.getByTestId("past-notice")).toHaveTextContent(
        "Diese Vorstellung hat bereits stattgefunden"
      );
      expect(screen.queryByTestId("ticket-button")).not.toBeInTheDocument();
    });

    it("shows no notice one millisecond before the end", async () => {
      nowAt(END, -1);
      await show(performance());

      expect(screen.queryByTestId("past-notice")).not.toBeInTheDocument();
    });

    it("uses the start as end when no end is known", async () => {
      nowAt(START);
      await show(performance({ timestamp_until: null }));

      expect(screen.getByTestId("past-notice")).toBeInTheDocument();
    });
  });

  describe("visit information", () => {
    it("leaves out every section without data", async () => {
      await show(
        performance({
          admission_minutes: null,
          hall_admission_minutes: null,
          timestamp_until: null,
          location: null,
        })
      );

      expect(screen.queryByTestId("performance-visit")).not.toBeInTheDocument();
      expect(screen.queryByText("Zum Besuch")).not.toBeInTheDocument();
      expect(document.body.textContent).not.toContain("null");
    });

    it("renders only the blocks that have data", async () => {
      await show(
        performance({
          admission_minutes: null,
          hall_admission_minutes: null,
          timestamp_until: null,
          visitor_info: "Bitte pünktlich sein.",
        })
      );

      expect(screen.getByTestId("visit-visitor-info")).toHaveTextContent(
        "Bitte pünktlich sein."
      );
      expect(screen.queryByText("Dauer")).not.toBeInTheDocument();
      expect(screen.queryByText(/Einlass/)).not.toBeInTheDocument();
      expect(screen.queryByText("Barrierefreiheit")).not.toBeInTheDocument();
      expect(screen.queryByText("Besonderes")).not.toBeInTheDocument();
    });

    it("shows accessibility and special notes as formatted text in the page", async () => {
      await show(
        performance({
          description: "<strong>Sonderhinweis</strong>",
          location: {
            id: 5,
            title: "Stadthalle",
            address: "Hauptstraße 1",
            lat: null,
            lng: null,
            directions: null,
            accessibility_info: "Aufzug vorhanden",
          },
        })
      );

      expect(screen.getByTestId("visit-accessibility")).toHaveTextContent(
        "Aufzug vorhanden"
      );
      expect(screen.getByText("Sonderhinweis").tagName).toBe("STRONG");
    });

    it("keeps directions out of the page flow", async () => {
      await show(performance({ location: withDirections() }));

      expect(screen.queryByTestId("visit-directions")).not.toBeInTheDocument();
      expect(screen.queryByText("Am Sandberg")).not.toBeInTheDocument();
    });
  });

  describe("directions button", () => {
    it("is missing without directions", async () => {
      await show(performance());

      expect(
        screen.queryByRole("button", { name: "Anfahrt und Parken" })
      ).not.toBeInTheDocument();
    });

    it("stands next to the ticket button, outlined instead of primary", async () => {
      await show(performance({ location: withDirections() }));

      const ticket = screen.getByTestId("ticket-button");
      const directions = screen.getByTestId("directions-button");

      expect(ticket.parentElement).toBe(directions.parentElement);
      expect(directions.className).toContain("MuiButton-outlined");
      expect(ticket.className).toContain("MuiButton-contained");
    });

    it("stands alone once tickets are closed", async () => {
      nowAt(START);
      await show(performance({ location: withDirections() }));

      expect(screen.queryByTestId("ticket-button")).not.toBeInTheDocument();
      expect(screen.getByTestId("directions-button")).toBeInTheDocument();
    });

    it("opens the formatted text and closes again", async () => {
      await show(performance({ location: withDirections() }));

      await userEvent.click(screen.getByTestId("directions-button"));

      const text = await screen.findByTestId("visit-directions");
      expect(
        within(text).getByRole("heading", { name: "Parken" })
      ).toBeInTheDocument();
      expect(within(text).getByText("Am Sandberg")).toBeInTheDocument();

      await userEvent.keyboard("{Escape}");
      await waitFor(() =>
        expect(screen.queryByTestId("visit-directions")).not.toBeInTheDocument()
      );
    });

    it("puts route planning into the opened content, only with coordinates", async () => {
      await show(
        performance({ location: withDirections({ lat: 51.84, lng: 8.29 }) })
      );

      expect(
        screen.queryByRole("link", { name: "Route planen" })
      ).not.toBeInTheDocument();

      await userEvent.click(screen.getByTestId("directions-button"));

      expect(
        await screen.findByRole("link", { name: "Route planen" })
      ).toHaveAttribute("href", expect.stringContaining("51.84,8.29"));
    });

    it("offers no route planning without coordinates", async () => {
      await show(performance({ location: withDirections() }));

      await userEvent.click(screen.getByTestId("directions-button"));
      await screen.findByTestId("visit-directions");

      expect(
        screen.queryByRole("link", { name: "Route planen" })
      ).not.toBeInTheDocument();
    });

    it("opens a dialog with a close button on narrow screens", async () => {
      // jsdom has no matchMedia; every query matches, so the narrow layout is used.
      window.matchMedia = ((query: string) => ({
        matches: true,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      })) as unknown as typeof window.matchMedia;
      await show(performance({ location: withDirections() }));

      await userEvent.click(screen.getByTestId("directions-button"));

      const dialog = await screen.findByRole("dialog");
      await userEvent.click(
        within(dialog).getByRole("button", { name: "Schließen" })
      );
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
      );
    });
  });

  describe("roles", () => {
    it("shows the portraits of the playing cast and hides empty roles", async () => {
      await show(
        performance({
          roles: rolesFor([
            role({
              id: 11,
              title: "Grace",
              participants: [{ portrait_ids: [1], cast_ids: [100] }],
            }),
            role({
              id: 12,
              title: "Empty Role",
              participants: [{ portrait_ids: [], cast_ids: [100] }],
            }),
          ]),
        })
      );

      const roles = screen.getByTestId("performance-roles");

      expect(within(roles).getByText("Grace")).toBeInTheDocument();
      expect(within(roles).getByText("Anna A")).toBeInTheDocument();
      expect(within(roles).queryByText("Empty Role")).not.toBeInTheDocument();
    });

    it("omits the whole section when no role has people", async () => {
      await show(
        performance({
          roles: rolesFor([
            role({
              id: 11,
              participants: [{ portrait_ids: [], cast_ids: [100] }],
            }),
          ]),
        })
      );

      expect(screen.queryByTestId("performance-roles")).not.toBeInTheDocument();
      expect(screen.queryByText("Darsteller")).not.toBeInTheDocument();
    });

    it("shows one tile per person with name and role name, each person once per role", async () => {
      await show(
        performance({
          roles: rolesFor([
            role({
              id: 11,
              title: "Annie",
              participants: [
                { portrait_ids: [1, 1], cast_ids: [100] },
                { portrait_ids: [1], cast_ids: [100] },
                { portrait_ids: [2], cast_ids: [101] },
                { portrait_ids: [3] },
              ],
            }),
            role({
              id: 12,
              title: "Molly",
              participants: [{ portrait_ids: [1], cast_ids: [100] }],
            }),
          ]),
        })
      );

      const tiles = within(
        screen.getByTestId("performance-tiles")
      ).getAllByTestId("project-role-portrait");

      expect(tiles.map((tile) => tile.textContent)).toEqual([
        "Anna AAnnie",
        "Berta BAnnie",
        "Clara CAnnie",
        "Anna AMolly",
      ]);
    });

    it("renders one grid per group", async () => {
      await show(
        performance({
          roles: rolesFor([
            role({
              id: 11,
              participants: [{ portrait_ids: [1, 2, 3], cast_ids: [100] }],
            }),
          ]),
        })
      );

      expect(screen.getAllByTestId("performance-role-group")).toHaveLength(1);
      expect(
        screen.getByRole("heading", { name: "Group" })
      ).toBeInTheDocument();
    });

    it("leaves out entries limited to another season", async () => {
      await show(
        performance({
          seasons: [{ id: 50, title: "Spielzeit 1" }],
          roles: rolesFor([
            role({
              id: 11,
              participants: [
                { portrait_ids: [1], season_ids: [50] },
                { portrait_ids: [2], season_ids: [60] },
              ],
            }),
          ]),
        })
      );

      expect(screen.getByText("Anna A")).toBeInTheDocument();
      expect(screen.queryByText("Berta B")).not.toBeInTheDocument();
    });

    it("omits a group whose entries all belong to other seasons", async () => {
      await show(
        performance({
          seasons: [{ id: 50, title: "Spielzeit 1" }],
          roles: rolesFor([
            role({
              id: 11,
              participants: [{ portrait_ids: [1], season_ids: [60] }],
            }),
          ]),
        })
      );

      expect(screen.queryByTestId("performance-roles")).not.toBeInTheDocument();
    });
  });

  describe("heading", () => {
    it("leads with the project, then category and title in one line, then the date", async () => {
      await show(performance());

      const lines = Array.from(header().children).map(
        (child) => child.className.match(/performance-[a-z]+/)?.[0]
      );

      expect(lines.slice(0, 3)).toEqual([
        "performance-title",
        "performance-subtitle",
        "performance-date",
      ]);
      expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
      expect(header().querySelector(".event-label")).toBeNull();
    });

    it("shows only the category when the title is missing", async () => {
      await show(performance({ title: "" }));

      expect(screen.getByTestId("performance-subtitle")).toHaveTextContent(
        /^Premiere$/
      );
    });

    it("shows only the title when the category is missing", async () => {
      await show(performance({ event: { id: 3, title: "" } }));

      expect(screen.getByTestId("performance-subtitle")).toHaveTextContent(
        /^Abendvorstellung$/
      );
    });

    it("shows a name that is both category and title once", async () => {
      await show(performance({ title: "premiere " }));

      expect(screen.getByTestId("performance-subtitle")).toHaveTextContent(
        /^Premiere$/
      );
    });

    it("keeps the date at most as large as the line below the project on small screens", () => {
      // Cast: the sx object is only read here as a plain tree of selectors.
      const styles = (
        performancePageStyles as unknown as (
          theme: typeof mfTheme
        ) => Record<string, Record<string, Record<string, unknown>>>
      )(mfTheme);
      const headerStyles = styles[".performance-header"];
      const small = mfTheme.breakpoints.down("sm");

      expect(headerStyles[".performance-subtitle"][small]).toEqual({
        fontSize: "1rem",
      });
      expect(headerStyles[".performance-date"][small]).toEqual({
        fontSize: "1rem",
        fontWeight: 400,
      });
    });

    it("gives the project title the size of the project title on the card", () => {
      // Cast: the sx objects are only read here as plain trees of selectors.
      const styles = (
        performancePageStyles as unknown as (
          theme: typeof mfTheme
        ) => Record<string, Record<string, Record<string, unknown>>>
      )(mfTheme);
      const cardStyles = nextPerformanceCardStyles(
        mfTheme
      ) as unknown as Record<string, Record<string, Record<string, unknown>>>;
      const title = styles[".performance-header"][".performance-title"];
      const cardTitle = cardStyles[".card-info"][".card-title"];
      const small = mfTheme.breakpoints.down("sm");

      expect(title.fontSize).toBe("clamp(1.75rem, 4vw, 2.5rem)");
      expect(title[small]).toEqual({ fontSize: "1.5rem" });
      expect(title.fontSize).toBe(cardTitle.fontSize);
      expect(title[small]).toEqual(cardTitle[small]);
    });
  });

  describe("filmstrip", () => {
    it("runs the people on stage in the header below the date and keeps the grid", async () => {
      await show(
        performance({
          roles: rolesFor([
            role({
              id: 11,
              title: "Grace",
              participants: [{ portrait_ids: [1, 2], cast_ids: [100] }],
            }),
          ]),
        })
      );

      const filmstrip = screen.getByTestId("filmstrip");
      const date = header().querySelector(".performance-date") as Node;

      expect(header()).toContainElement(filmstrip);
      // Tickets and directions come first, the band follows them.
      expect(
        screen.getByTestId("ticket-button").compareDocumentPosition(filmstrip) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
      expect(header().lastElementChild).toBe(filmstrip);
      expect(
        date.compareDocumentPosition(filmstrip) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
      expect(
        within(filmstrip)
          .getAllByTestId("filmstrip-tile")
          .filter((tile) => tile.dataset.reachable === "true")
          .map((tile) => tile.querySelector(".filmstrip-name")?.textContent)
      ).toEqual(["Anna A", "Berta B"]);
      expect(
        within(screen.getByTestId("performance-roles")).getAllByTestId(
          "project-role-portrait"
        )
      ).toHaveLength(2);
      // The page's own data feeds the band; the performance is not loaded a second time.
      expect(loadPerformance).toHaveBeenCalledTimes(1);
    });

    it("takes the place of the actions when there are none", async () => {
      await show(
        performance({
          ticket_url: null,
          roles: rolesFor([
            role({
              id: 11,
              participants: [{ portrait_ids: [1], cast_ids: [100] }],
            }),
          ]),
        })
      );

      const actions = header().querySelector(".header-actions") as Element;

      expect(actions.children).toHaveLength(0);
      expect(actions.nextElementSibling).toBe(screen.getByTestId("filmstrip"));
    });

    it("is shown before admission too", async () => {
      nowAt(START, -30 * 86_400_000);
      await show(
        performance({
          roles: rolesFor([
            role({
              id: 11,
              participants: [{ portrait_ids: [1], cast_ids: [100] }],
            }),
          ]),
        })
      );

      expect(screen.getByTestId("filmstrip")).toBeInTheDocument();
    });

    it("is left out without people on stage", async () => {
      await show(
        performance({
          roles: rolesFor([
            role({ id: 11, participants: [{ portrait_ids: [1] }] }),
          ]),
        })
      );

      expect(screen.getByTestId("performance-roles")).toBeInTheDocument();
      expect(screen.queryByTestId("filmstrip")).not.toBeInTheDocument();
    });
  });

  describe("errors and routing", () => {
    it("shows the not-found view for performance_not_found", async () => {
      await show(
        Object.assign(new Error("Not Found"), {
          response: { data: { errorcode: "performance_not_found" } },
        })
      );

      expect(
        screen.getByText("Seite nicht gefunden (404)")
      ).toBeInTheDocument();
      expect(
        screen.queryByTestId("performance-content")
      ).not.toBeInTheDocument();
    });

    it("hands non-numeric ids to the generic page renderer", async () => {
      renderPage("/projekte/annie/vorstellungen/programm");

      expect(await screen.findByTestId("generic-page")).toBeInTheDocument();
      expect(loadPerformance).not.toHaveBeenCalled();
    });
  });

  describe("persisted store", () => {
    it("starts from an old stored state and leaves the project roles untouched", async () => {
      const oldRole = role({ id: 11, title: "Stored Role" });
      localStorage.setItem(
        "mfStore",
        JSON.stringify({
          // Written in this tab's session: a state of another session is not taken over at all.
          state: {
            roles: { 11: { ...oldRole, hash: "stored" } },
            tabSession: getOwnTabSession(),
          },
          version: 0,
        })
      );
      await useGlobalStore.persist.rehydrate();

      await show(
        performance({
          roles: rolesFor([
            role({
              id: 11,
              title: "Grace",
              hash: "filtered",
              participants: [{ portrait_ids: [1], cast_ids: [100] }],
            }),
          ]),
        })
      );

      expect(
        within(screen.getByTestId("performance-roles")).getByText("Anna A")
      ).toBeInTheDocument();

      const stored = useGlobalStore.getState().roles[11];
      expect(stored.hash).toBe("stored");
      expect(stored.title).toBe("Stored Role");
    });
  });
});
