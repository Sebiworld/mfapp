import { describe, expect, it } from "vitest";
import { getGroupPlaceholderPath, hasGroupImage } from "../groupPlaceholder";
import { getGroupImageBoxWidth } from "../groupImageSize";

describe("getGroupPlaceholderPath", () => {
  it("returns the same image for the same id", () => {
    expect(getGroupPlaceholderPath(123)).toBe(getGroupPlaceholderPath(123));
  });

  it("gives consecutive ids different images and uses all four", () => {
    const paths = [100, 101, 102, 103].map(getGroupPlaceholderPath);

    expect(new Set(paths).size).toBe(4);
    for (const id of [7, 8, 9, 10, 11]) {
      expect(getGroupPlaceholderPath(id)).not.toBe(
        getGroupPlaceholderPath(id + 1)
      );
    }
    for (const path of paths) {
      expect(path).toMatch(
        /^\/img\/portrait-group\/portrait-placeholder-group-[1-4]\.jpg$/
      );
    }
  });

  it("still returns an image for odd ids", () => {
    for (const id of [0, -3, 2.5, NaN]) {
      expect(getGroupPlaceholderPath(id)).toMatch(
        /portrait-placeholder-group-/
      );
    }
  });
});

describe("hasGroupImage", () => {
  it("counts an image with a file name only", () => {
    expect(hasGroupImage({ main_image: { basename: "a.jpg" } as never })).toBe(
      true
    );
    expect(hasGroupImage({ main_image: undefined })).toBe(false);
    expect(hasGroupImage({ main_image: {} as never })).toBe(false);
  });

  it("treats an empty list as no image and a filled list as an image", () => {
    expect(hasGroupImage({ main_image: [] as never })).toBe(false);
    expect(
      hasGroupImage({ main_image: [{ basename: "a.jpg" }] as never })
    ).toBe(true);
  });
});

describe("getGroupImageBoxWidth", () => {
  it("limits the 1500 x 650 placeholder by the width", () => {
    expect(getGroupImageBoxWidth(1500, 650)).toBe(560);
  });

  it("limits tall images by the height and never enlarges", () => {
    expect(getGroupImageBoxWidth(800, 800)).toBe(320);
    expect(getGroupImageBoxWidth(200, 100)).toBe(200);
  });
});
