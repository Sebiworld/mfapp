import { describe, expect, it } from "vitest";
import {
  DEFAULT_FRAME_RATIO,
  getGalleryFrameRatio,
} from "../getGalleryFrameRatio";

const img = (width: number, height: number) => ({ width, height });

describe("getGalleryFrameRatio", () => {
  it("takes the most common ratio among landscape images", () => {
    const ratio = getGalleryFrameRatio([
      img(1600, 900),
      img(1500, 1000),
      img(1200, 800),
      img(900, 1350),
      img(3000, 2000),
    ]);

    expect(ratio).toBeCloseTo(3 / 2, 3);
  });

  it("keeps 16:9 and 3:2 apart", () => {
    expect(getGalleryFrameRatio([img(1920, 1080)])).toBeCloseTo(16 / 9, 3);
    expect(getGalleryFrameRatio([img(1800, 1200)])).toBeCloseTo(3 / 2, 3);
  });

  it("takes the first landscape ratio on a tie", () => {
    expect(
      getGalleryFrameRatio([img(800, 1200), img(1600, 900), img(1500, 1000)])
    ).toBeCloseTo(16 / 9, 3);
  });

  it("falls back to 8:5 without a landscape image", () => {
    expect(getGalleryFrameRatio([])).toBe(DEFAULT_FRAME_RATIO);
    expect(
      getGalleryFrameRatio([img(800, 1200), img(1000, 1000), img(0, 0)])
    ).toBe(DEFAULT_FRAME_RATIO);
  });
});
