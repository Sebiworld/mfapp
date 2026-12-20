import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { THEME_ID, ThemeProvider } from "@mui/material/styles";
import { toast } from "react-toastify";
import { mfTheme } from "@styles/theme/mfTheme";
import { reloadApp } from "@utils/functions/reloadApp";
import { markSplashGone } from "../splashScreen/splashSignal";
import { Layout } from "../Layout";

vi.mock("react-toastify", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
  ToastContainer: () => null,
  Slide: () => null,
  cssTransition: () => () => null,
}));
vi.mock("../header/Header", () => ({ Header: () => null }));
vi.mock("../footer/Footer", () => ({ Footer: () => null }));

const reload = vi.fn();
const originalLocation = window.location;

const renderLayout = (): void => {
  const router = createMemoryRouter(
    [{ path: "/", element: <Layout />, children: [] }],
    { initialEntries: ["/"] }
  );

  render(
    <ThemeProvider theme={{ [THEME_ID]: mfTheme }}>
      <RouterProvider router={router} />
    </ThemeProvider>
  );
};

describe("Layout: notice left before a reload", () => {
  beforeEach(() => {
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...originalLocation, reload },
    });
  });

  afterEach(() => {
    Object.defineProperty(window, "location", {
      configurable: true,
      value: originalLocation,
    });
  });

  it("shows the notice of a logout once the splash is gone, and only once", () => {
    reloadApp({ type: "success", message: "Du bist jetzt ausgeloggt." });

    renderLayout();
    expect(toast.success).not.toHaveBeenCalled();

    act(() => {
      markSplashGone();
    });

    expect(toast.success).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledWith("Du bist jetzt ausgeloggt.");
  });
});
