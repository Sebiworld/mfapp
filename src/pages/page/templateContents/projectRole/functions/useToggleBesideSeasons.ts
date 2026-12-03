import { RefObject, useLayoutEffect, useState } from "react";

// Gap between the last season button and the cards/list switch; the minimum the two need to stand on one line.
const MIN_GAP = 8;
// Height of a season button; the switch is centred in a bar of the same line, so taller buttons would not align.
const BUTTON_HEIGHT = 44;

/**
 * Tells whether the cards/list switch fits on the last line of the season buttons, so it can stand there at the right
 * end instead of in a row of its own. Measured from the layout, independent of where the switch currently stands.
 * @param root Element of the role page that holds the season buttons and the toolbar.
 * @returns `true` when the switch fits beside the last season button.
 */
export const measureToggleBesideSeasons = (root: HTMLElement): boolean => {
  const row = root.querySelector<HTMLElement>(".season-selection");
  const toggle = root.querySelector<HTMLElement>(
    ".role-toolbar .role-view-toggle"
  );

  if (!row || !toggle) {
    return false;
  }

  const buttons = Array.from(row.children) as HTMLElement[];
  const last = buttons[buttons.length - 1];

  if (!last) {
    return false;
  }

  const rects = buttons.map((button) => button.getBoundingClientRect());

  if (rects.some((rect) => rect.height > BUTTON_HEIGHT + 1)) {
    return false;
  }

  const rowRect = row.getBoundingClientRect();
  const free =
    rowRect.right - parseFloat(getComputedStyle(row).paddingRight || "0");
  const lastRect = rects[rects.length - 1];

  return (
    lastRect.right + MIN_GAP + toggle.getBoundingClientRect().width <= free
  );
};

/**
 * Keeps track of whether the cards/list switch fits beside the season buttons; re-measured when the width, the fonts
 * or the content change.
 * @param ref Element of the role page.
 * @param enabled `false` when there is no season row or no toolbar to put the switch in.
 * @param deps Values whose change can change the widths of the buttons or the switch.
 * @returns `true` while the switch fits on the last line of the season buttons.
 */
export const useToggleBesideSeasons = (
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
  deps: unknown[]
): boolean => {
  const [fits, setFits] = useState(false);

  useLayoutEffect(() => {
    const root = ref.current;

    if (!enabled || !root) {
      setFits(false);
      return;
    }

    const measure = () => setFits(measureToggleBesideSeasons(root));
    measure();

    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(measure);
    observer?.observe(root);

    // Fonts change the widths once they are loaded; measure again then, unless the effect has ended.
    let isActive = true;
    const measureAfterFonts = async () => {
      await document.fonts?.ready;

      if (isActive) {
        measure();
      }
    };
    void measureAfterFonts();

    return () => {
      isActive = false;
      observer?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, enabled, ...deps]);

  return enabled && fits;
};
