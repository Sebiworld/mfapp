import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reloadApp, takePendingToast } from "../reloadApp";

const reload = vi.fn();
const originalLocation = window.location;

describe("reloadApp", () => {
  beforeEach(() => {
    reload.mockClear();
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

  it("reloads and keeps the notice for the reloaded tab, once", () => {
    reloadApp({ type: "success", message: "Du bist jetzt ausgeloggt." });

    expect(reload).toHaveBeenCalledTimes(1);
    expect(takePendingToast()).toEqual({
      type: "success",
      message: "Du bist jetzt ausgeloggt.",
    });
    expect(takePendingToast()).toBeNull();
  });

  it("keeps a warning as a warning", () => {
    reloadApp({ type: "warning", message: "Bitte neu anmelden." });

    expect(takePendingToast()).toEqual({
      type: "warning",
      message: "Bitte neu anmelden.",
    });
  });

  it("reloads without a notice", () => {
    reloadApp();

    expect(reload).toHaveBeenCalledTimes(1);
    expect(takePendingToast()).toBeNull();
  });

  it("ignores a stored notice of another shape", () => {
    reloadApp({ type: "success", message: "ok" });
    const key = Object.keys(sessionStorage)[0];
    sessionStorage.setItem(key, JSON.stringify({ type: "info", message: 3 }));

    expect(takePendingToast()).toBeNull();
  });
});
