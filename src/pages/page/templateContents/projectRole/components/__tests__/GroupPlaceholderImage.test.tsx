import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import { GroupPlaceholderImage } from "../GroupPlaceholderImage";

const mockPosition = (top: number, complete: boolean): void => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
    top,
  } as DOMRect);
  vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(
    complete
  );
};

describe("GroupPlaceholderImage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("is decorative and has the placeholder's shape", () => {
    const { container } = render(<GroupPlaceholderImage roleId={6} />);
    const img = container.querySelector("img") as HTMLImageElement;

    expect(img).toHaveAttribute("alt", "");
    expect(img).toHaveAttribute("width", "1500");
    expect(img).toHaveAttribute("height", "650");
    expect(img.getAttribute("src")).toBe(
      "/img/portrait-group/portrait-placeholder-group-3.jpg"
    );
  });

  it("fades in like a real image when it loads below the visible area", () => {
    mockPosition(5000, false);
    const { container } = render(<GroupPlaceholderImage roleId={1} />);
    const img = container.querySelector("img") as HTMLImageElement;

    expect(img).toHaveClass("is-fading-in");

    fireEvent.load(img);

    expect(img).toHaveClass("is-loaded");
    expect(img).not.toHaveClass("is-fading-in");
  });

  it("shows at once when it is already in view", () => {
    mockPosition(10, false);
    const { container } = render(<GroupPlaceholderImage roleId={1} />);
    const img = container.querySelector("img") as HTMLImageElement;

    expect(img).not.toHaveClass("is-fading-in");
  });
});
