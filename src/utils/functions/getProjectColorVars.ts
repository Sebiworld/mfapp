import { CSSProperties } from "react";

// Project colours that menus and dialogs need; they are set for the project page only, and portals render outside it.
const PROJECT_COLOR_VARS = [
  "--mf-palette-projectPrimary-main",
  "--mf-palette-projectPrimary-contrastText",
];

/**
 * Reads the project colours where an element stands (inside the project page), so they can be handed on to a portal
 * (menu, dialog) that renders outside of it.
 * @param element Element inside the project page, usually the button that opens the portal.
 * @returns The colour variables as inline style values for the portal's paper.
 */
export const getProjectColorVars = (element: HTMLElement): CSSProperties => {
  const styles = getComputedStyle(element);

  return Object.fromEntries(
    PROJECT_COLOR_VARS.map((name) => [
      name,
      styles.getPropertyValue(name).trim(),
    ])
  ) as CSSProperties;
};
