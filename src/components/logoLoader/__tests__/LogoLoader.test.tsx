import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { THEME_ID, ThemeProvider } from "@mui/material/styles";
import { mfTheme } from "@styles/theme/mfTheme";
import "@utils/i18n/i18n";

// Loaded fresh for every test: the splash signal lives in module state.
let markSplashGone: () => void;
let isContentPending: () => boolean;
let LogoLoader: typeof import("../LogoLoader").LogoLoader;

const mockReducedMotion = (reduce: boolean): void => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query.includes("prefers-reduced-motion"),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
};

const renderLoader = () =>
  render(
    <ThemeProvider theme={{ [THEME_ID]: mfTheme }} noSsr defaultMode="light">
      <LogoLoader />
    </ThemeProvider>
  );

describe("LogoLoader", () => {
  beforeEach(async () => {
    vi.resetModules();
    mockReducedMotion(false);
    ({ markSplashGone, isContentPending } =
      await import("@core/splashScreen/splashSignal"));
    ({ LogoLoader } = await import("../LogoLoader"));
  });

  it("is a status for screen readers with the loading text", () => {
    renderLoader();

    const loader = screen.getByRole("status");

    expect(loader).toHaveAttribute("aria-busy", "true");
    expect(loader).toHaveTextContent("Wird geladen");
  });

  it("holds the splash while mounted and releases it on unmount", () => {
    const { unmount } = renderLoader();

    expect(isContentPending()).toBe(true);

    unmount();

    expect(isContentPending()).toBe(false);
  });

  it("draws no logo while the splash is still there, so there is no second logo", () => {
    renderLoader();

    expect(screen.getByTestId("logo-loader")).toHaveClass("is-waiting");
    expect(document.querySelector(".logo-wrap")).toBeNull();

    act(() => markSplashGone());

    expect(screen.getByTestId("logo-loader")).not.toHaveClass("is-waiting");
    expect(document.querySelector(".logo-wrap")).not.toBeNull();
    expect(document.querySelector(".logo-shimmer")).not.toBeNull();
  });

  it("shows a still logo without shimmer with reduced motion", () => {
    mockReducedMotion(true);
    markSplashGone();
    renderLoader();

    expect(document.querySelector(".logo-wrap")).not.toBeNull();
    expect(document.querySelector(".logo-shimmer")).toBeNull();
  });

  it("carries on without a delay when it started under the splash, and waits when it starts later", () => {
    const first = renderLoader();

    expect(screen.getByTestId("logo-loader")).toHaveClass("is-immediate");

    first.unmount();
    markSplashGone();
    renderLoader();

    expect(screen.getByTestId("logo-loader")).not.toHaveClass("is-immediate");
  });

  describe("loaders that follow each other", () => {
    const at = (ms: number) => vi.spyOn(performance, "now").mockReturnValue(ms);

    it("a second loader right after the first skips fade-in and entrance", () => {
      markSplashGone();
      at(1000);
      const first = renderLoader();
      at(1700);
      first.unmount();
      at(1710);
      renderLoader();

      const loader = screen.getByTestId("logo-loader");

      expect(loader).toHaveClass("is-continued");
      expect(loader.style.getPropertyValue("--mf-splash-elapsed")).toBe(
        "410ms"
      );
    });

    it("a second loader while the delay of the first still runs waits only for the rest", () => {
      markSplashGone();
      at(1000);
      const first = renderLoader();
      at(1100);
      first.unmount();
      renderLoader();

      const loader = screen.getByTestId("logo-loader");

      expect(loader).not.toHaveClass("is-continued");
      expect(loader.style.getPropertyValue("--logo-loader-delay")).toBe(
        "200ms"
      );
    });

    it("a loader long after the last one starts a new chain", () => {
      markSplashGone();
      at(1000);
      const first = renderLoader();
      at(1700);
      first.unmount();
      at(5000);
      renderLoader();

      const loader = screen.getByTestId("logo-loader");

      expect(loader).not.toHaveClass("is-continued");
      expect(loader.style.getPropertyValue("--logo-loader-delay")).toBe(
        "300ms"
      );
    });
  });
});
