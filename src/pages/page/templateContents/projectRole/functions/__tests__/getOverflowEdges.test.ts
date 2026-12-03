import { describe, expect, it } from "vitest";
import { getOverflowEdges } from "../getOverflowEdges";

describe("getOverflowEdges", () => {
  it("shows no hint when everything fits", () => {
    expect(getOverflowEdges(0, 500, 500)).toEqual({
      hasStart: false,
      hasEnd: false,
    });
    expect(getOverflowEdges(0, 500, 501)).toEqual({
      hasStart: false,
      hasEnd: false,
    });
  });

  it("hints at the end at the start of an overflowing bar", () => {
    expect(getOverflowEdges(0, 500, 900)).toEqual({
      hasStart: false,
      hasEnd: true,
    });
  });

  it("hints at both sides in the middle", () => {
    expect(getOverflowEdges(200, 500, 900)).toEqual({
      hasStart: true,
      hasEnd: true,
    });
  });

  it("hints at the start only once the end is reached", () => {
    expect(getOverflowEdges(400, 500, 900)).toEqual({
      hasStart: true,
      hasEnd: false,
    });
    expect(getOverflowEdges(399.5, 500, 900)).toEqual({
      hasStart: true,
      hasEnd: false,
    });
  });
});
