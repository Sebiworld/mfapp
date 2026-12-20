import { describe, expect, it } from "vitest";
import { selectProjectCssVars } from "../projects.selectors";
import { themeVarsToCssVars } from "../themeVarsToCssVars";
import { GlobalStore } from "../../global.store";

const themeVars = [
  { name: "main", value: "#cc272a" },
  { name: "500", value: "#cc272a" },
  { name: "--custom", value: "1px" },
];

describe("themeVarsToCssVars", () => {
  it("returns undefined for missing or empty input", () => {
    expect(themeVarsToCssVars(undefined)).toBeUndefined();
    expect(themeVarsToCssVars([])).toBeUndefined();
  });

  it("maps names onto projectPrimary variables", () => {
    const result = themeVarsToCssVars(themeVars);

    expect(result?.["--mf-palette-projectPrimary-main"]).toBe("#cc272a");
    expect(result?.["--custom"]).toBe("1px");
  });

  it("matches the output of selectProjectCssVars", () => {
    const state = {
      projects: { 5: { id: 5, theme_vars: themeVars } },
      projectDetails: {},
    } as unknown as GlobalStore;

    expect(selectProjectCssVars(5)(state)).toEqual(
      themeVarsToCssVars(themeVars),
    );
  });
});
