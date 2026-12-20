import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useGlobalStore } from "@src/store/global.store";
import { PageDtoVariant } from "@models/page/page-dto-variant.model";
import {
  installTabSessionSync,
  startNewTabSession,
  TAB_SESSION_KEY,
} from "../tabSession";

const MARKER = "zz-marker-of-the-previous-account";

const reload = vi.fn();
const originalLocation = window.location;

/** Puts a page into this tab's store, as a page loaded by an authorized account would be. */
const storeMarkerPage = (): void => {
  useGlobalStore.setState((state) => {
    state.pages["/marker/"] = {
      id: 999,
      title: MARKER,
      template: { name: "basic_page" },
    } as unknown as PageDtoVariant; // only the fields the test reads
    return state;
  });
};

/** What another tab leaves in the storage when it logs out or switches the account. */
const GUEST_STORE = JSON.stringify({ state: { pages: {} }, version: 1 });

/**
 * Plays another tab of the same browser: it writes a new session and its store, then the browser tells this tab.
 * @param notify `false` keeps the storage event back, like a tab that has not been told yet.
 */
const otherTabChangesAccount = (notify = true): void => {
  localStorage.setItem(TAB_SESSION_KEY, "session-of-the-other-tab");
  localStorage.setItem("mfStore", GUEST_STORE);

  if (notify) {
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: TAB_SESSION_KEY,
        newValue: "session-of-the-other-tab",
        storageArea: localStorage,
      })
    );
  }
};

/** Any later state change of this tab, e.g. a navigation that stores the next page. */
const navigateInThisTab = (): void => {
  useGlobalStore.setState((state) => {
    state.pages["/next/"] = {
      id: 1000,
      title: "next page",
      template: { name: "basic_page" },
    } as unknown as PageDtoVariant; // only the fields the test reads
    return state;
  });
};

describe("tab session", () => {
  let uninstall: () => void = () => undefined;

  beforeEach(() => {
    reload.mockClear();
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...originalLocation, reload },
    });
    useGlobalStore.setState((state) => {
      state.pages = {};
      return state;
    });
    uninstall = installTabSessionSync();
  });

  afterEach(() => {
    uninstall();
    Object.defineProperty(window, "location", {
      configurable: true,
      value: originalLocation,
    });
  });

  it("reloads when another tab changes the account and writes nothing of its own state back", () => {
    storeMarkerPage();
    expect(localStorage.getItem("mfStore")).toContain(MARKER);

    otherTabChangesAccount();

    expect(reload).toHaveBeenCalledTimes(1);

    navigateInThisTab();

    expect(localStorage.getItem("mfStore")).toBe(GUEST_STORE);
    expect(localStorage.getItem("mfStore")).not.toContain(MARKER);
  });

  it("refuses to write back before the storage event has arrived, and reloads then", () => {
    storeMarkerPage();

    otherTabChangesAccount(false);
    navigateInThisTab();

    expect(localStorage.getItem("mfStore")).toBe(GUEST_STORE);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("reloads a tab restored from the back-forward cache after another tab changed the account", () => {
    // A tab in the back-forward cache misses the storage event.
    uninstall();
    otherTabChangesAccount(false);
    uninstall = installTabSessionSync();

    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true })
    );

    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("does not reload a tab restored from the back-forward cache while the account is the same", () => {
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true })
    );

    expect(reload).not.toHaveBeenCalled();
  });

  it("reloads only once however often the other tab writes", () => {
    otherTabChangesAccount();
    otherTabChangesAccount();
    navigateInThisTab();

    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("keeps writing and does not reload while the account stays the same", () => {
    storeMarkerPage();
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: "mfStore",
        newValue: GUEST_STORE,
        storageArea: localStorage,
      })
    );
    navigateInThisTab();

    expect(reload).not.toHaveBeenCalled();
    expect(localStorage.getItem("mfStore")).toContain("next page");
  });

  it("keeps writing after this tab changed the account itself", () => {
    startNewTabSession();
    navigateInThisTab();

    expect(reload).not.toHaveBeenCalled();
    expect(localStorage.getItem("mfStore")).toContain("next page");
    expect(localStorage.getItem(TAB_SESSION_KEY)).toBeTruthy();
  });

  it("makes room when the storage is full, so the other tabs still learn of the change", () => {
    localStorage.setItem("mfStore", "x".repeat(10));
    const setItem = Storage.prototype.setItem;
    let refusals = 0;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
      this: Storage,
      key: string,
      value: string
    ) {
      // Full until the persisted store has been removed.
      if (key === TAB_SESSION_KEY && this.getItem("mfStore") !== null) {
        refusals += 1;
        throw new DOMException("full", "QuotaExceededError");
      }

      setItem.call(this, key, value);
    });

    startNewTabSession();

    expect(refusals).toBe(1);
    expect(localStorage.getItem(TAB_SESSION_KEY)).toBeTruthy();
    expect(localStorage.getItem(TAB_SESSION_KEY)).not.toBe("initial");
  });

  it("gives every account change a new session", () => {
    startNewTabSession();
    const first = localStorage.getItem(TAB_SESSION_KEY);
    startNewTabSession();

    expect(first).toBeTruthy();
    expect(localStorage.getItem(TAB_SESSION_KEY)).not.toBe(first);
  });
});
