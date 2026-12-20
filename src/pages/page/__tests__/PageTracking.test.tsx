import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { THEME_ID, ThemeProvider } from "@mui/material/styles";
import { mfTheme } from "@styles/theme/mfTheme";
import { PageDtoVariant } from "@models/page/page-dto-variant.model";
import { useGlobalStore } from "@src/store/global.store";
import { pagesStoreActions } from "@src/store/pages/pages.actions";
import { isShownContentPublic } from "@src/context/appContext/linkTracking";
import { Page } from "../Page";

const loadPage = vi.fn();
vi.mock("@api/hooks/usePagesApi", () => ({
  usePagesApi: () => ({ loadPage }),
}));

const trackPageView = vi.fn();
const appContext = vi.hoisted(() => ({
  value: { matomoInstance: null as unknown },
}));
vi.mock("@src/context/appContext/useAppContext", () => ({
  useAppContext: () => appContext.value,
}));

// Only what the page sends to the tracker is under test here.
vi.mock("../pageContents/PageContents", () => ({
  PageContents: ({ page }: { page?: PageDtoVariant }) =>
    page ? <div data-testid="contents">{page.title}</div> : null,
}));
vi.mock("../projectPage/ProjectPage", () => ({
  ProjectPage: ({ children }: { children?: React.ReactNode }) => (
    <>{children}</>
  ),
}));
vi.mock("@components/breadcrumbs/Breadcrumbs", () => ({
  Breadcrumbs: () => null,
}));
vi.mock("@components/SeoHeaders", () => ({ SeoHeaders: () => null }));

/**
 * Builds a page answer.
 * @param title Page title.
 * @param isPublic Value of `is_public`; `undefined` leaves the field out, like an older backend.
 * @returns The page.
 */
const pageOf = (title: string, isPublic?: boolean): PageDtoVariant => {
  const page = {
    id: 10,
    title,
    locked: false,
    template: { id: 1, name: "basic_page", label: "Seite" },
  } as unknown as PageDtoVariant; // only the fields the page reads

  return isPublic === undefined ? page : { ...page, is_public: isPublic };
};

/**
 * Lets the page request answer with the page, storing it like the real request does.
 * @param page The page to answer with.
 */
const answerWith = (page: PageDtoVariant): void => {
  loadPage.mockImplementation(async (path: string) => {
    pagesStoreActions.addPage(path, page);

    return page;
  });
};

const renderPage = (path: string) => {
  const router = createMemoryRouter([{ path: "*", element: <Page /> }], {
    initialEntries: [path],
  });

  render(
    <ThemeProvider theme={{ [THEME_ID]: mfTheme }}>
      <RouterProvider router={router} />
    </ThemeProvider>
  );

  return router;
};

describe("Page: page view tracking", () => {
  beforeEach(() => {
    useGlobalStore.setState({ pages: {} });
    loadPage.mockReset();
    trackPageView.mockReset();
    appContext.value = { matomoInstance: { trackPageView } };
  });

  it("tracks a public page", async () => {
    answerWith(pageOf("Öffentlich", true));

    renderPage("/seite/");
    await screen.findByText("Öffentlich");

    await waitFor(() => expect(trackPageView).toHaveBeenCalledTimes(1));
    expect(isShownContentPublic()).toBe(true);
  });

  it("does not track a page that is not public", async () => {
    answerWith(pageOf("Intern", false));

    renderPage("/seite/");
    await screen.findByText("Intern");
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    expect(trackPageView).not.toHaveBeenCalled();
    expect(isShownContentPublic()).toBe(false);
  });

  it("does not track a page without the field", async () => {
    answerWith(pageOf("Ohne Angabe"));

    renderPage("/seite/");
    await screen.findByText("Ohne Angabe");
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    expect(trackPageView).not.toHaveBeenCalled();
    expect(isShownContentPublic()).toBe(false);
  });

  it("stops link tracking when the next page is not public", async () => {
    answerWith(pageOf("Öffentlich", true));
    const router = renderPage("/seite/");
    await waitFor(() => expect(isShownContentPublic()).toBe(true));

    answerWith(pageOf("Intern", false));
    await act(async () => {
      await router.navigate("/intern/");
    });
    await screen.findByText("Intern");

    expect(isShownContentPublic()).toBe(false);
  });

  it("does not count a page as public while it loads after a navigation, even with a public stored copy", async () => {
    answerWith(pageOf("Öffentlich", true));
    const router = renderPage("/seite/");
    await waitFor(() => expect(isShownContentPublic()).toBe(true));

    pagesStoreActions.addPage("/intern/", pageOf("Gespeichert", true));
    let answer: (page: PageDtoVariant) => void = () => undefined;
    loadPage.mockImplementation(
      (path: string) =>
        new Promise<PageDtoVariant>((resolve) => {
          answer = (page) => {
            pagesStoreActions.addPage(path, page);
            resolve(page);
          };
        })
    );
    await act(async () => {
      await router.navigate("/intern/");
    });
    await screen.findByText("Gespeichert");

    expect(isShownContentPublic()).toBe(false);

    await act(async () => {
      answer(pageOf("Jetzt intern", false));
    });
    await screen.findByText("Jetzt intern");

    expect(isShownContentPublic()).toBe(false);
  });

  it("waits for the answer instead of trusting a stored copy", async () => {
    pagesStoreActions.addPage("/seite/", pageOf("Gespeichert", true));
    answerWith(pageOf("Jetzt intern", false));

    renderPage("/seite/");
    await screen.findByText("Jetzt intern");
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    expect(trackPageView).not.toHaveBeenCalled();
  });

  it("tracks once the tracker is ready, and every visit of a path once", async () => {
    appContext.value = { matomoInstance: null };
    answerWith(pageOf("Öffentlich", true));

    const router = renderPage("/seite/");
    await screen.findByText("Öffentlich");
    expect(trackPageView).not.toHaveBeenCalled();

    appContext.value = { matomoInstance: { trackPageView } };
    await act(async () => {
      await router.navigate("/seite/?filter=1");
    });
    await waitFor(() => expect(trackPageView).toHaveBeenCalledTimes(1));

    await act(async () => {
      await router.navigate("/andere/");
    });
    await act(async () => {
      await router.navigate("/seite/");
    });
    await waitFor(() => expect(trackPageView).toHaveBeenCalledTimes(3));
  });
});
