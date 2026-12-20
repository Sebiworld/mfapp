import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { SecretCodePage } from "../SecretCodePage";
import { isShownContentPublic } from "@src/context/appContext/linkTracking";
import "@utils/i18n/i18n";

const trackPageView = vi.fn();
vi.mock("@src/context/appContext/useAppContext", () => ({
  useAppContext: () => ({ matomoInstance: { trackPageView } }),
}));
vi.mock("@utils/hooks/useMotionSafeReward", () => ({
  useMotionSafeReward: () => ({ reward: vi.fn(), isAnimating: false }),
}));

describe("SecretCodePage: page view tracking", () => {
  beforeEach(() => {
    trackPageView.mockReset();
  });

  it("tracks with its own address and title, not those left by the page before", async () => {
    // Title and address of a page visited before, which may not be public.
    document.title = "zz-title-of-the-page-before";
    window.history.replaceState({}, "", "/zz-page-before/");

    render(<SecretCodePage />);

    await waitFor(() => expect(trackPageView).toHaveBeenCalledTimes(1));
    expect(trackPageView).toHaveBeenCalledWith(
      `${window.location.origin}/secret-code`,
      { documentTitle: "Geheimer Code" }
    );
  });

  it("lets its links be reported while it is shown", () => {
    const view = render(<SecretCodePage />);

    expect(isShownContentPublic()).toBe(true);

    view.unmount();
    expect(isShownContentPublic()).toBe(false);
  });
});
