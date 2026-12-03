/**
 * Loaders that follow each other (page, then the content of the page) belong to one chain: the logo is not faded in
 * and not animated again, it carries on where the earlier one was. Lives in memory only.
 */
const CHAIN_GAP_MS = 400;

/** Time a loader waits before its logo shows, counted from the start of a chain. */
export const LOGO_LOADER_DELAY_MS = 300;

/** Fade-in time of the logo; a later loader of the chain skips it once this has passed. */
export const LOGO_LOADER_FADE_MS = 200;

let active = 0;
let endedAt = Number.NEGATIVE_INFINITY;
// When the logo of the chain shows (may lie ahead while its delay runs); `null` while the splash is still up.
let visibleAt: number | null = null;

/**
 * Reads where the chain stands, without changing it.
 * @param now Current time in ms.
 * @returns Time since the logo showed (negative while its delay runs), or `null` when there is no chain to continue.
 */
export const readChainElapsed = (now: number): number | null => {
  const isAlive = active > 0 || now - endedAt < CHAIN_GAP_MS;

  if (!isAlive || visibleAt === null) {
    return null;
  }

  return now - visibleAt;
};

/**
 * Registers a mounted loader.
 * @param now Current time in ms.
 * @param isSplashGone `true` when the splash is already gone, so the delay starts now.
 */
export const joinChain = (now: number, isSplashGone: boolean): void => {
  const isAlive = active > 0 || now - endedAt < CHAIN_GAP_MS;

  if (!isAlive) {
    visibleAt = isSplashGone ? now + LOGO_LOADER_DELAY_MS : null;
  }

  active += 1;
};

/**
 * Tells the chain that the splash is gone: the logo shows from now on (without delay for a loader that started
 * under the splash).
 * @param now Current time in ms.
 */
export const markChainVisible = (now: number): void => {
  if (visibleAt === null) {
    visibleAt = now;
  }
};

/**
 * Unregisters a loader.
 * @param now Current time in ms.
 */
export const leaveChain = (now: number): void => {
  active = Math.max(0, active - 1);
  endedAt = now;
};

/** Position of the logo on screen (viewport coordinates). */
export interface LogoPosition {
  x: number;
  y: number;
}

let lastPosition: LogoPosition | null = null;

/**
 * Remembers where a loader's logo stood when it went away.
 * @param position Position of the logo, or `null` when it was not shown.
 */
export const saveLogoPosition = (position: LogoPosition | null): void => {
  lastPosition = position;
};

/**
 * Reads where the logo of the loader that just went away stood.
 * @param now Current time in ms.
 * @returns The position while the chain is alive, otherwise `null`.
 */
export const readLogoPosition = (now: number): LogoPosition | null =>
  active > 0 || now - endedAt < CHAIN_GAP_MS ? lastPosition : null;
