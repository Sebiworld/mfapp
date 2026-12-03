import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { FC, useRef } from "react";
import { useIsStuck } from "../useIsStuck";

const Probe: FC<{ top?: string }> = ({ top = "64px" }) => {
  const ref = useRef<HTMLDivElement>(null);
  const isStuck = useIsStuck(ref);

  return (
    <div ref={ref} data-testid="bar" style={{ top }}>
      {isStuck ? "stuck" : "rests"}
    </div>
  );
};

const setBarTop = (value: number): void => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    top: value,
  } as DOMRect);
};

describe("useIsStuck", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("rests while the element stands below its offset", () => {
    setBarTop(400);
    render(<Probe />);

    expect(screen.getByTestId("bar")).toHaveTextContent("rests");
  });

  it("counts as stuck once the element is held at its offset, and rests again when scrolled back", async () => {
    setBarTop(400);
    render(<Probe />);

    act(() => {
      setBarTop(64);
      fireEvent.scroll(window);
    });
    await vi.waitFor(() =>
      expect(screen.getByTestId("bar")).toHaveTextContent("stuck")
    );

    act(() => {
      setBarTop(300);
      fireEvent.scroll(window);
    });
    await vi.waitFor(() =>
      expect(screen.getByTestId("bar")).toHaveTextContent("rests")
    );
  });

  it("does not count as stuck without a resolvable offset", () => {
    setBarTop(0);
    render(<Probe top="auto" />);

    expect(screen.getByTestId("bar")).toHaveTextContent("rests");
  });
});
