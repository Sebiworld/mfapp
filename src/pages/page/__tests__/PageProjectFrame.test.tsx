import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { THEME_ID, ThemeProvider } from "@mui/material/styles";
import { mfTheme } from "@styles/theme/mfTheme";
import { PageDtoVariant } from "@models/page/page-dto-variant.model";
import { ProjectDetailsDto, ProjectDto } from "@models/project-dto.model";
import { useGlobalStore } from "@src/store/global.store";
import { pagesStoreActions } from "@src/store/pages/pages.actions";
import { clearProjectDetailsPrefetch } from "@api/prefetch/projectDetailsPrefetch";
import { clearNextPerformancesPrefetch } from "@api/prefetch/nextPerformancesPrefetch";
import { Layout } from "@core/Layout";
import { Page } from "../Page";
import "@utils/i18n/i18n";

const loadPage = vi.fn();
vi.mock("@api/hooks/usePagesApi", () => ({
  usePagesApi: () => ({ loadPage }),
}));

const loadProjectDetails = vi.fn();
vi.mock("@api/hooks/useProjectsApi", () => ({
  useProjectsApi: () => ({ loadProjectDetails }),
}));

const loadNextPerformances = vi.fn();
vi.mock("@api/hooks/usePerformancesApi", () => ({
  usePerformancesApi: () => ({ loadNextPerformances }),
}));

vi.mock("../pageContents/PageContents", () => ({
  PageContents: ({ page }: { page?: PageDtoVariant }) =>
    page ? <div data-testid="contents" /> : null,
}));

// The frame itself is tested with ProjectPage; here only which project the page asks it to show.
vi.mock("../projectPage/ProjectPage", () => ({
  ProjectPage: ({
    awaitingProjectId,
    children,
  }: {
    awaitingProjectId?: number;
    children?: React.ReactNode;
  }) => (
    <div
      data-testid="frame"
      data-awaiting-project={awaitingProjectId ?? "none"}
    >
      {children}
    </div>
  ),
}));
vi.mock("@components/errorCard/ErrorCard", () => ({
  ErrorCard: () => <div data-testid="error-card" />,
}));
vi.mock("@components/breadcrumbs/Breadcrumbs", () => ({
  Breadcrumbs: () => null,
}));
vi.mock("@components/SeoHeaders", () => ({ SeoHeaders: () => null }));
vi.mock("@src/context/appContext/useAppContext", () => ({
  useAppContext: () => ({}),
}));
vi.mock("react-toastify", () => ({
  ToastContainer: () => null,
  Slide: () => null,
  cssTransition: () => () => null,
}));
vi.mock("@core/header/Header", () => ({ Header: () => null }));
vi.mock("@core/footer/Footer", () => ({ Footer: () => null }));

const PROJECT_ID = 3;

const ROLE_PAGE = {
  id: 20,
  project_id: PROJECT_ID,
  template: { id: 1, name: "project_roles_container", label: "Rollen" },
} as unknown as PageDtoVariant; // only the fields the page reads

const renderPage = (path: string) => {
  const router = createMemoryRouter(
    [
      {
        path: "/",
        element: <Layout />,
        children: [{ path: "*", element: <Page /> }],
      },
    ],
    { initialEntries: [path] }
  );

  return render(
    <ThemeProvider theme={{ [THEME_ID]: mfTheme }} noSsr defaultMode="light">
      <RouterProvider router={router} />
    </ThemeProvider>
  );
};

/** Lets the page request stay open until the returned function answers it. */
const holdPageRequest = (): (() => void) => {
  let answer: () => void = () => undefined;

  loadPage.mockImplementation(
    (path: string) =>
      new Promise((resolve) => {
        answer = () => {
          pagesStoreActions.addPage(path, ROLE_PAGE);
          resolve(ROLE_PAGE);
        };
      })
  );

  return () => answer();
};

describe("Page project frame while loading", () => {
  beforeEach(() => {
    useGlobalStore.setState((state) => {
      state.pages = {};
      state.projects = {
        [PROJECT_ID]: {
          id: PROJECT_ID,
          title: "Annie",
          url: "/projekte/annie/",
        } as ProjectDto,
      };
      state.projectDetails = {};
      return state;
    });
    clearProjectDetailsPrefetch();
    clearNextPerformancesPrefetch();
    loadPage.mockReset();
    loadProjectDetails.mockReset();
    loadProjectDetails.mockResolvedValue(true);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("asks for the frame of the project of the path while the first content loads, once its details are known", async () => {
    useGlobalStore.setState((state) => {
      state.projectDetails = {
        [PROJECT_ID]: { id: PROJECT_ID } as ProjectDetailsDto,
      };
      return state;
    });
    const answer = holdPageRequest();

    renderPage("/projekte/annie/rollen/");

    expect(screen.getByTestId("frame")).toHaveAttribute(
      "data-awaiting-project",
      String(PROJECT_ID)
    );
    expect(screen.getByTestId("logo-loader")).toBeInTheDocument();
    expect(screen.queryByTestId("contents")).toBeNull();

    answer();

    await waitFor(() => {
      expect(screen.getByTestId("contents")).toBeInTheDocument();
    });
    expect(screen.getByTestId("frame")).toHaveAttribute(
      "data-awaiting-project",
      "none"
    );
  });

  it("keeps the whole page on the logo while the project details are not known", () => {
    holdPageRequest();

    renderPage("/projekte/annie/rollen/");

    expect(screen.getByTestId("frame")).toHaveAttribute(
      "data-awaiting-project",
      "none"
    );
    expect(screen.getByTestId("logo-loader")).toBeInTheDocument();
  });

  it("asks for no frame on a path outside every project", () => {
    useGlobalStore.setState((state) => {
      state.projectDetails = {
        [PROJECT_ID]: { id: PROJECT_ID } as ProjectDetailsDto,
      };
      return state;
    });
    holdPageRequest();

    renderPage("/impressum/");

    expect(screen.getByTestId("frame")).toHaveAttribute(
      "data-awaiting-project",
      "none"
    );
  });

  describe("with an error answer", () => {
    const withDetails = () =>
      useGlobalStore.setState((state) => {
        state.projectDetails = {
          [PROJECT_ID]: { id: PROJECT_ID } as ProjectDetailsDto,
        };
        return state;
      });

    it("keeps the project frame around the error card below a project path", async () => {
      withDetails();
      loadPage.mockResolvedValue(new Error("not found"));

      renderPage("/projekte/annie/unbekannt/");

      const card = await screen.findByTestId("error-card");

      expect(screen.getByTestId("frame")).toContainElement(card);
      expect(screen.getByTestId("frame")).toHaveAttribute(
        "data-awaiting-project",
        String(PROJECT_ID)
      );
      expect(screen.queryByTestId("logo-loader")).toBeNull();
    });

    it("shows the error card without a frame when the project details are not known", async () => {
      loadPage.mockResolvedValue(new Error("not found"));

      renderPage("/projekte/annie/unbekannt/");

      const card = await screen.findByTestId("error-card");

      expect(screen.getByTestId("frame")).not.toContainElement(card);
      expect(screen.getByTestId("frame")).toHaveAttribute(
        "data-awaiting-project",
        "none"
      );
    });

    it("shows the error card without a frame outside every project", async () => {
      withDetails();
      loadPage.mockResolvedValue(new Error("not found"));

      renderPage("/unbekannt/");

      const card = await screen.findByTestId("error-card");

      expect(screen.getByTestId("frame")).not.toContainElement(card);
      expect(screen.getByTestId("frame")).toHaveAttribute(
        "data-awaiting-project",
        "none"
      );
    });
  });
});
