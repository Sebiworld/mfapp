import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getRoleStartScrollTarget,
  rememberPositionBeforeSwitch,
  scrollAfterSwitch,
  scrollToRoleStartSettled,
} from "../roleStartScroll";

const setScrollY = (value: number): void => {
  Object.defineProperty(window, "scrollY", { value, configurable: true });
};

describe("scroll after the cards/list switch", () => {
  const scrollTo = vi.fn();

  beforeEach(() => {
    document.body.innerHTML = '<div class="project-role"></div>';
    window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
    scrollTo.mockClear();
    vi.stubGlobal("requestAnimationFrame", () => 0);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setScrollY(0);
  });

  it("scrolls up when the page was further down than the start of the content", () => {
    setScrollY(500);
    // The content starts 300px down the document.
    vi.spyOn(
      document.querySelector(".project-role")!,
      "getBoundingClientRect"
    ).mockReturnValue({ top: 300 - 500 } as DOMRect);
    rememberPositionBeforeSwitch();
    scrollAfterSwitch();

    expect(scrollTo).toHaveBeenCalledWith({ top: 300, behavior: "instant" });
  });

  it("keeps the position when the page was not further down", () => {
    setScrollY(0);
    rememberPositionBeforeSwitch();
    scrollAfterSwitch();

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("does nothing without a remembered position and uses a position only once", () => {
    scrollAfterSwitch();
    setScrollY(500);
    rememberPositionBeforeSwitch();
    scrollAfterSwitch();
    scrollTo.mockClear();
    scrollAfterSwitch();

    expect(scrollTo).not.toHaveBeenCalled();
  });
});

describe("scroll target with a sticky toolbar", () => {
  afterEach(() => {
    setScrollY(0);
    document.body.innerHTML = "";
  });

  // A toolbar of 60px that sticks 72px below the top; the content joins it without a gap.
  const renderToolbar = (nextTop: number): void => {
    document.body.innerHTML =
      '<div class="project-role"><div class="role-toolbar" style="top: 72px"></div><div class="content"></div></div>';
    const toolbar = document.querySelector(".role-toolbar") as HTMLElement;
    Object.defineProperty(toolbar, "offsetHeight", { value: 60 });
    // The toolbar itself is held at the header while stuck, so only the content's edge tells where it rests.
    toolbar.getBoundingClientRect = () => ({ top: 72 }) as DOMRect;
    (document.querySelector(".content") as HTMLElement).getBoundingClientRect =
      () => ({ top: nextTop }) as DOMRect;
  };

  it("takes the resting place from the content below, not from the stuck toolbar", () => {
    setScrollY(1000);
    // The content's top is at 132 in the viewport, 1132 in the document: the toolbar rests at 1072.
    renderToolbar(132);

    expect(getRoleStartScrollTarget()).toBe(1072 - 72);
  });

  it("gives the same target at any scroll position", () => {
    setScrollY(0);
    renderToolbar(1132);

    expect(getRoleStartScrollTarget()).toBe(1000);
  });
});

describe("keeping the start of the role content in place while the layout settles", () => {
  let docTop = 300;
  let frames = new Map<number, FrameRequestCallback>();
  let nextFrame = 1;
  let scrollTo: ReturnType<typeof vi.fn>;

  /** Runs the animation frames that are waiting, one round. */
  const runFrame = (): void => {
    const waiting = [...frames.values()];
    frames = new Map();
    waiting.forEach((callback) => callback(0));
  };

  beforeEach(() => {
    docTop = 300;
    frames = new Map();
    nextFrame = 1;
    setScrollY(0);
    document.body.innerHTML = '<div class="project-role"></div>';
    document.querySelector(".project-role")!.getBoundingClientRect = () =>
      ({ top: docTop - window.scrollY }) as DOMRect;

    // Like the browser, an instant scroll moves the position.
    scrollTo = vi.fn((options: ScrollToOptions) =>
      setScrollY(options.top ?? 0)
    );
    window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      frames.set(nextFrame, callback);
      return nextFrame++;
    });
    vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    setScrollY(0);
    document.body.innerHTML = "";
  });

  it("follows a start that moves while images above it load", () => {
    scrollToRoleStartSettled();

    expect(scrollTo).toHaveBeenLastCalledWith({
      top: 300,
      behavior: "instant",
    });

    docTop = 420;
    runFrame();

    expect(scrollTo).toHaveBeenLastCalledWith({
      top: 420,
      behavior: "instant",
    });
    expect(scrollTo).toHaveBeenCalledTimes(2);

    runFrame();

    expect(scrollTo).toHaveBeenCalledTimes(2);
  });

  it("stops as soon as the visitor scrolls on their own", () => {
    scrollToRoleStartSettled();
    setScrollY(700);
    docTop = 500;
    runFrame();

    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(frames.size).toBe(0);
  });

  it("ends early when the returned function is called", () => {
    const cancel = scrollToRoleStartSettled();
    cancel();
    docTop = 500;
    runFrame();

    expect(scrollTo).toHaveBeenCalledTimes(1);
  });

  it("does nothing on a page without role content", () => {
    document.body.innerHTML = "";

    scrollToRoleStartSettled();

    expect(scrollTo).not.toHaveBeenCalled();
    expect(frames.size).toBe(0);
  });
});
