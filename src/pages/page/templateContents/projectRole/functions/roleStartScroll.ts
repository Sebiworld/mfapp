/**
 * Scroll position at which the start of the role content stands at its resting place right below the fixed header:
 * the jump bar (it carries the cards/list switch), on pages without a bar the toolbar (which sticks as well),
 * otherwise the top edge of the role content. Measured from the layout, so it follows the real header height on
 * desktop and phone.
 * @returns The scroll position in px, or `null` when the page shows no role content.
 */
export const getRoleStartScrollTarget = (): number | null => {
  // Both bars stick, so their own position says nothing about their resting place; the content below them joins
  // them without a gap, so that one's top edge minus the bar height is the resting top.
  const bar =
    document.querySelector<HTMLElement>(".role-jumpbar") ??
    document.querySelector<HTMLElement>(".role-toolbar");

  if (bar) {
    const next = bar.nextElementSibling;

    if (next) {
      const restTop =
        next.getBoundingClientRect().top + window.scrollY - bar.offsetHeight;
      const offset = parseFloat(getComputedStyle(bar).top) || 0;

      return Math.max(0, Math.round(restTop - offset));
    }

    if (bar.classList.contains("role-jumpbar")) {
      return null;
    }
  }

  const roleContent = document.querySelector<HTMLElement>(".project-role");

  if (!roleContent) {
    return null;
  }

  // The header publishes its height as a custom property on the layout shell; the role content inherits it.
  const headerVar = parseFloat(
    getComputedStyle(roleContent).getPropertyValue("--header-height")
  );
  const offset = Number.isNaN(headerVar)
    ? (document.querySelector("header")?.offsetHeight ?? 0)
    : headerVar;
  const restTop = roleContent.getBoundingClientRect().top + window.scrollY;

  return Math.max(0, Math.round(restTop - offset));
};

/**
 * Scrolls to a measured position. Instant: the content below is replaced at the same time, so an animation would
 * run over changing content.
 * @param top Scroll position in px.
 */
export const scrollToPosition = (top: number): void => {
  window.scrollTo({ top, behavior: "instant" });
};

// Scroll position at the click on the cards/list switch; kept here and not in the switch, because the switch is
// another element after the change (bar and toolbar each carry one).
let positionBeforeSwitch: number | null = null;

/** Remembers where the page stood when the visitor pressed the cards/list switch. */
export const rememberPositionBeforeSwitch = (): void => {
  positionBeforeSwitch = window.scrollY;
};

/**
 * After the other view stands: when the page was further down than the start of the content is now, scrolls up to
 * that start (the switch of the new view then stands right below the header) and holds it while the layout
 * settles; otherwise leaves the position. Does nothing without a remembered position.
 */
export const scrollAfterSwitch = (): void => {
  const from = positionBeforeSwitch;
  positionBeforeSwitch = null;

  if (from === null) {
    return;
  }

  const target = getRoleStartScrollTarget();

  if (target !== null && from > target) {
    // The new view may still be growing (cards load their images): keep the position while it settles.
    scrollToRoleStartSettled();
  }
};

/** How long the position is corrected while the layout above the content (images, heading) is still settling. */
const SETTLE_MS = 1500;

/**
 * Scrolls to the start of the role content and keeps it there while the layout above it settles (images load and
 * change heights). Stops at once when the visitor scrolls on their own.
 * @returns A function that ends the correction early (the page was left).
 */
export const scrollToRoleStartSettled = (): (() => void) => {
  const first = getRoleStartScrollTarget();

  if (first === null) {
    return () => undefined;
  }

  scrollToPosition(first);

  let lastSet = window.scrollY;
  let frame = 0;
  const end = performance.now() + SETTLE_MS;

  const tick = () => {
    if (performance.now() > end || Math.abs(window.scrollY - lastSet) >= 1) {
      return;
    }

    const target = getRoleStartScrollTarget();

    if (target !== null && Math.abs(target - lastSet) >= 1) {
      scrollToPosition(target);
      lastSet = window.scrollY;
    }

    frame = requestAnimationFrame(tick);
  };

  frame = requestAnimationFrame(tick);

  return () => cancelAnimationFrame(frame);
};
