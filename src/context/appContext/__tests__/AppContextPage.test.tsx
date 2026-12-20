import { afterEach, describe, expect, it, vi } from "vitest";
import { ReactNode, useLayoutEffect } from "react";
import { act, fireEvent, render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { initMatomo } from "@certible/use-matomo";
import { AppContextProvider } from "../AppContextProvider";
import { AppContextPage } from "../AppContextPage";
import {
  isShownContentPublic,
  usePublicContentLinkTracking,
} from "../linkTracking";

vi.mock("@certible/use-matomo", () => ({
  initMatomo: vi.fn(() => ({
    trackPageView: vi.fn(),
    setUserId: vi.fn(),
    push: vi.fn(),
  })),
}));

const TICKET_SHOP = "https://tickets.example.org/show-of-the-project";

/**
 * Stands for a page whose answer says whether it is public.
 * @param props.isPublic Value of `is_public` in the answer.
 * @returns A page with a link to a ticket shop.
 */
const PageWithTicketLink = ({ isPublic }: { isPublic: boolean }) => {
  usePublicContentLinkTracking(isPublic);

  return (
    <>
      <a href={TICKET_SHOP}>Tickets</a>
      <a href={TICKET_SHOP}>
        <span>Ticket shop</span>
      </a>
      <a href={`${TICKET_SHOP}/ignored`} className="matomo_ignore">
        Ignored
      </a>
    </>
  );
};

/**
 * Renders the tracker setup with a page.
 * @param page The page to show.
 * @returns The render result.
 */
const renderWithTracker = (page?: ReactNode) => {
  vi.stubEnv("DEV", false);
  vi.stubEnv("VITE_TRACKING_URL", "https://tracking.example.org/");
  vi.stubEnv("VITE_TRACKING_SITE_ID", "1");

  return render(
    <MemoryRouter>
      <AppContextProvider>
        <AppContextPage>{page}</AppContextPage>
      </AppContextProvider>
    </MemoryRouter>
  );
};

/**
 * Returns the `push` of the tracker the setup created last.
 * @returns The mocked function.
 */
const trackerPush = () =>
  vi.mocked(initMatomo).mock.results.at(-1)?.value.push as ReturnType<
    typeof vi.fn
  >;

/**
 * Tells whether the tracker was asked to report a link.
 * @param push The tracker's `push`.
 * @returns `true` after a `trackLink`.
 */
const hasReportedLink = (push: ReturnType<typeof vi.fn>): boolean =>
  push.mock.calls.some(([command]) => command[0] === "trackLink");

describe("AppContextPage: tracker setup", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.mocked(initMatomo).mockClear();
    window.history.replaceState(null, "", "/");
  });

  it("does not let the tracker count the first page on its own", () => {
    vi.stubEnv("DEV", false);
    vi.stubEnv("VITE_TRACKING_URL", "https://tracking.example.org/");
    vi.stubEnv("VITE_TRACKING_SITE_ID", "1");

    render(
      <MemoryRouter>
        <AppContextProvider>
          <AppContextPage />
        </AppContextProvider>
      </MemoryRouter>
    );

    expect(initMatomo).toHaveBeenCalledTimes(1);
    expect(initMatomo).toHaveBeenCalledWith(
      expect.objectContaining({ trackInitialView: false })
    );
  });

  it("leaves Matomo's own link tracking off, which would stay on for every later page", () => {
    renderWithTracker();

    expect(initMatomo).toHaveBeenCalledWith(
      expect.objectContaining({ enableLinkTracking: false })
    );
  });

  it("reports a link only from a page that is public", () => {
    const view = renderWithTracker(<PageWithTicketLink isPublic={false} />);
    const push = trackerPush();

    fireEvent.click(view.getByRole("link", { name: "Tickets" }));
    expect(push).not.toHaveBeenCalledWith(
      expect.arrayContaining(["trackLink"])
    );

    view.rerender(
      <MemoryRouter>
        <AppContextProvider>
          <AppContextPage>
            <PageWithTicketLink isPublic />
          </AppContextPage>
        </AppContextProvider>
      </MemoryRouter>
    );
    fireEvent.click(view.getByRole("link", { name: "Tickets" }));

    expect(push).toHaveBeenCalledWith(["trackLink", TICKET_SHOP, "link"]);
  });

  it("stops reporting links once the public page is gone", () => {
    const view = renderWithTracker(<PageWithTicketLink isPublic />);
    const push = trackerPush();

    view.rerender(
      <MemoryRouter>
        <AppContextProvider>
          <AppContextPage>
            <PageWithTicketLink isPublic={false} />
          </AppContextPage>
        </AppContextProvider>
      </MemoryRouter>
    );
    fireEvent.click(view.getByRole("link", { name: "Tickets" }));

    expect(push).not.toHaveBeenCalledWith(
      expect.arrayContaining(["trackLink"])
    );
  });

  it("does not report a link once the address has changed, while the public page is still shown", () => {
    const view = renderWithTracker(<PageWithTicketLink isPublic />);
    const push = trackerPush();

    // The router changes the address first; the public page leaves only with the next commit.
    act(() => {
      window.history.pushState(null, "", "/projects/not-released/");
    });
    fireEvent.click(view.getByRole("link", { name: "Tickets" }));

    expect(hasReportedLink(push)).toBe(false);
  });

  it("reports middle clicks and the context menu, but not other buttons", () => {
    const view = renderWithTracker(<PageWithTicketLink isPublic />);
    const push = trackerPush();
    const link = view.getByRole("link", { name: "Tickets" });

    fireEvent(link, new MouseEvent("auxclick", { bubbles: true, button: 2 }));
    expect(hasReportedLink(push)).toBe(false);

    fireEvent(link, new MouseEvent("auxclick", { bubbles: true, button: 1 }));
    expect(push).toHaveBeenLastCalledWith(["trackLink", TICKET_SHOP, "link"]);

    push.mockClear();
    fireEvent.contextMenu(link);
    expect(push).toHaveBeenLastCalledWith(["trackLink", TICKET_SHOP, "link"]);
  });

  it("reports a click on an element inside a link, and none on a link marked to be ignored", () => {
    const view = renderWithTracker(<PageWithTicketLink isPublic />);
    const push = trackerPush();

    fireEvent.click(view.getByText("Ignored"));
    expect(hasReportedLink(push)).toBe(false);

    fireEvent.click(view.getByText("Ticket shop"));
    expect(push).toHaveBeenLastCalledWith(["trackLink", TICKET_SHOP, "link"]);
  });

  it("takes the public flag back in the commit that leaves the public page", () => {
    const seenInCommit: boolean[] = [];
    /**
     * Notes what a click handled right after the commit would see.
     * @param props.step Changes with every commit.
     * @returns Nothing visible.
     */
    const CommitProbe = ({ step }: { step: number }) => {
      useLayoutEffect(() => {
        seenInCommit.push(isShownContentPublic());
      }, [step]);

      return null;
    };
    const view = render(
      <>
        <PageWithTicketLink isPublic />
        <CommitProbe step={1} />
      </>
    );

    view.rerender(
      <>
        <PageWithTicketLink isPublic={false} />
        <CommitProbe step={2} />
      </>
    );

    expect(seenInCommit).toEqual([true, false]);
  });
});
