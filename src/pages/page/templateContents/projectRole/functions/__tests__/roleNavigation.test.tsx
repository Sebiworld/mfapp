import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";

const scrollToRoleStartSettled = vi.fn();
vi.mock("../roleStartScroll", () => ({
  scrollToRoleStartSettled,
}));

let useTrackNavigation: () => void;
let useScrollToRoleStart: (isReady: boolean) => void;
let router: ReturnType<typeof createMemoryRouter>;
let setReady: (value: boolean) => void;

const Probe = () => {
  useTrackNavigation();
  return null;
};

// Stands for the role page: mounted for every path, reports ready state through `setReady`.
import { useEffect, useState } from "react";
const RolePage = () => {
  const [ready, setReadyState] = useState(true);
  useEffect(() => {
    setReady = setReadyState;
  }, [setReadyState]);
  useScrollToRoleStart(ready);
  return null;
};

const setup = async (initial: string) => {
  router = createMemoryRouter(
    [
      {
        path: "*",
        element: (
          <>
            <Probe />
            <RolePage />
          </>
        ),
      },
    ],
    { initialEntries: [initial] }
  );
  render(<RouterProvider router={router} />);
  scrollToRoleStartSettled.mockClear();
};

describe("scrolling to the start of the role content", () => {
  beforeEach(async () => {
    vi.resetModules();
    scrollToRoleStartSettled.mockReset();
    ({ useTrackNavigation, useScrollToRoleStart } =
      await import("../roleNavigation"));
  });

  it("scrolls when a link leads from a role page to another one of the same project", async () => {
    await setup("/projekte/annie/rollen/");
    await act(async () => {
      await router.navigate("/projekte/annie/rollen/cast/");
    });

    expect(scrollToRoleStartSettled).toHaveBeenCalledTimes(1);
  });

  it("leaves navigation from outside the role pages alone", async () => {
    await setup("/projekte/annie/");
    await act(async () => {
      await router.navigate("/projekte/annie/rollen/");
    });

    expect(scrollToRoleStartSettled).not.toHaveBeenCalled();
  });

  it("leaves a role page of another project alone", async () => {
    await setup("/projekte/annie/rollen/");
    await act(async () => {
      await router.navigate("/projekte/oliver/rollen/");
    });

    expect(scrollToRoleStartSettled).not.toHaveBeenCalled();
  });

  it("leaves a change of the query on the same page alone", async () => {
    await setup("/projekte/annie/rollen/cast/");
    await act(async () => {
      await router.navigate("/projekte/annie/rollen/cast/?ansicht=liste", {
        replace: true,
      });
    });

    expect(scrollToRoleStartSettled).not.toHaveBeenCalled();
  });

  it("leaves Back and Forward to the browser", async () => {
    await setup("/projekte/annie/rollen/");
    await act(async () => {
      await router.navigate("/projekte/annie/rollen/cast/");
    });
    scrollToRoleStartSettled.mockClear();
    await act(async () => {
      await router.navigate(-1);
    });

    expect(scrollToRoleStartSettled).not.toHaveBeenCalled();
  });

  it("waits until the content stands and scrolls once", async () => {
    await setup("/projekte/annie/rollen/");
    await act(async () => {
      setReady(false);
    });
    await act(async () => {
      await router.navigate("/projekte/annie/rollen/cast/");
    });

    expect(scrollToRoleStartSettled).not.toHaveBeenCalled();

    await act(async () => {
      setReady(true);
    });
    expect(scrollToRoleStartSettled).toHaveBeenCalledTimes(1);

    await act(async () => {
      setReady(false);
    });
    await act(async () => {
      setReady(true);
    });
    expect(scrollToRoleStartSettled).toHaveBeenCalledTimes(1);
  });
});

describe("stopping the scroll to the top the router starts", () => {
  const scrollTo = vi.fn();

  beforeEach(async () => {
    vi.resetModules();
    scrollToRoleStartSettled.mockReset();
    scrollTo.mockReset();
    window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
    Object.defineProperty(window, "scrollY", {
      value: 640,
      configurable: true,
    });
    ({ useTrackNavigation, useScrollToRoleStart } =
      await import("../roleNavigation"));
  });

  const instantStop = { top: 640, behavior: "instant" };

  it("holds the current position when a link leads to another role page of the project", async () => {
    await setup("/projekte/annie/rollen/");
    await act(async () => {
      await router.navigate("/projekte/annie/rollen/cast/");
    });

    expect(scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollTo).toHaveBeenCalledWith(instantStop);
  });

  it("leaves Back and Forward to the browser", async () => {
    await setup("/projekte/annie/rollen/");
    await act(async () => {
      await router.navigate("/projekte/annie/rollen/cast/");
    });
    scrollTo.mockClear();
    await act(async () => {
      await router.navigate(-1);
    });

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("leaves a link to the role pages of another project alone", async () => {
    await setup("/projekte/annie/rollen/");
    await act(async () => {
      await router.navigate("/projekte/oliver/rollen/");
    });

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("leaves a link from outside the role pages alone", async () => {
    await setup("/projekte/annie/");
    await act(async () => {
      await router.navigate("/projekte/annie/rollen/");
    });

    expect(scrollTo).not.toHaveBeenCalled();
  });
});

describe("ending the correction when the role page is left", () => {
  it("cancels the running correction when the page unmounts", async () => {
    vi.resetModules();
    const cancel = vi.fn();
    scrollToRoleStartSettled.mockReset();
    scrollToRoleStartSettled.mockReturnValue(cancel);
    ({ useTrackNavigation, useScrollToRoleStart } =
      await import("../roleNavigation"));

    await setup("/projekte/annie/rollen/");
    await act(async () => {
      await router.navigate("/projekte/annie/rollen/cast/");
    });
    expect(scrollToRoleStartSettled).toHaveBeenCalledTimes(1);
    expect(cancel).not.toHaveBeenCalled();

    await act(async () => {
      await router.navigate("/projekte/annie/");
    });

    expect(cancel).toHaveBeenCalled();
  });
});
