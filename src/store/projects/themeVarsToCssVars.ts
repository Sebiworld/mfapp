import { isValidArray } from "@utils/functions/isValidArray";
import { hexToRgb } from "@utils/functions/hexToRgb";

/**
 * Maps project theme variables onto the `--mf-palette-projectPrimary-*` CSS variables.
 * Names starting with `--` are passed through unchanged.
 * @returns The variables, or `undefined` when there are no theme variables.
 */
export const themeVarsToCssVars = (
  themeVars?: { name: string; value: string }[],
): Record<string, string> | undefined => {
  if (!isValidArray(themeVars) || !themeVars.length) {
    return;
  }

  const output: { [key: string]: string } = {};

  for (const item of themeVars) {
    if (
      item?.name === undefined ||
      item?.value === undefined ||
      typeof item.name !== "string"
    ) {
      continue;
    }

    if (item.name.startsWith("--")) {
      output[item.name] = item.value;
      continue;
    }

    output[`--mf-palette-projectPrimary-${item.name}`] = item.value;
  }

  // Contrast text
  if (!output["--mf-palette-projectPrimary-contrastText"]) {
    output["--mf-palette-projectPrimary-contrastText"] =
      output["--mf-palette-projectPrimary-solidColor"];
  }

  // light
  if (!output["--mf-palette-projectPrimary-light"]) {
    output["--mf-palette-projectPrimary-light"] =
      output["--mf-palette-projectPrimary-300"];
  }

  // dark
  if (!output["--mf-palette-projectPrimary-dark"]) {
    output["--mf-palette-projectPrimary-dark"] =
      output["--mf-palette-projectPrimary-700"];
  }

  // Light Rgb
  if (!output["--mf-palette-projectPrimary-lightRgb"]) {
    output["--mf-palette-projectPrimary-lightRgb"] =
      hexToRgb(output["--mf-palette-projectPrimary-200"], true) || "";
  }

  // Main Rgb
  if (!output["--mf-palette-projectPrimary-mainRgb"]) {
    output["--mf-palette-projectPrimary-mainRgb"] =
      hexToRgb(output["--mf-palette-projectPrimary-500"], true) || "";
  }

  // Dark Rgb
  if (!output["--mf-palette-projectPrimary-lightRgb"]) {
    output["--mf-palette-projectPrimary-lightRgb"] =
      hexToRgb(output["--mf-palette-projectPrimary-700"], true) || "";
  }

  // Light Channel
  if (!output["--mf-palette-projectPrimary-lightChannel"]) {
    output["--mf-palette-projectPrimary-lightChannel"] =
      output["--mf-palette-projectPrimary-lightRgb"]?.replaceAll(",", " ") ||
      "";
  }

  // Main Channel
  if (!output["--mf-palette-projectPrimary-mainChannel"]) {
    output["--mf-palette-projectPrimary-mainChannel"] =
      output["--mf-palette-projectPrimary-mainRgb"]?.replaceAll(",", " ") ||
      "";
  }

  // Dark Channel
  if (!output["--mf-palette-projectPrimary-darkChannel"]) {
    output["--mf-palette-projectPrimary-darkChannel"] =
      output["--mf-palette-projectPrimary-darkRgb"]?.replaceAll(",", " ") ||
      "";
  }

  // Alert filled color
  if (!output["--mf-palette-Alert-projectPrimaryFilledColor"]) {
    output["--mf-palette-Alert-projectPrimaryFilledColor"] =
      output["--mf-palette-projectPrimary-solidColor"];
  }

  // Alert filled bg
  if (!output["--mf-palette-Alert-projectPrimaryFilledBg"]) {
    output["--mf-palette-Alert-projectPrimaryFilledBg"] =
      output["--mf-palette-projectPrimary-500"];
  }

  // Alert icon color
  if (!output["--mf-palette-Alert-projectPrimaryIconColor"]) {
    output["--mf-palette-Alert-projectPrimaryIconColor"] =
      output["--mf-palette-projectPrimary-500"];
  }

  // Alert standard color
  if (!output["--mf-palette-Alert-projectPrimaryColor"]) {
    output["--mf-palette-Alert-projectPrimaryColor"] =
      output["--mf-palette-projectPrimary-800"];
  }

  // Alert standard bg
  if (!output["--mf-palette-Alert-projectPrimaryStandardBg"]) {
    output["--mf-palette-Alert-projectPrimaryStandardBg"] =
      `rgba(${output["--mf-palette-projectPrimary-mainRgb"]}, 0.2)`;
  }

  return output;
};
