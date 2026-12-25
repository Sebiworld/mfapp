/** Id of the static splash in `index.html` that shows until React renders its own splash on top of it. */
export const BOOT_SPLASH_ID = "mf-boot-splash";

/**
 * Tells how long the static splash from `index.html` has been playing, so the React splash can continue its entrance
 * and shimmer at the same point instead of starting over.
 * @returns Milliseconds since the static splash started, or 0 when there is none (already removed, or no start time).
 */
export const getBootSplashElapsedMs = (): number => {
  const start = window.__mfBootSplashStart;

  if (!document.getElementById(BOOT_SPLASH_ID) || typeof start !== "number") {
    return 0;
  }

  return Math.max(0, Math.round(performance.now() - start));
};

/**
 * Removes the static splash from `index.html` and stops its timer for the "loading takes long" hint. Safe to call
 * repeatedly and when it is already gone.
 */
export const removeBootSplash = (): void => {
  clearTimeout(window.__mfBootSlowTimer);
  document.getElementById(BOOT_SPLASH_ID)?.remove();
};

/** sessionStorage key of the greeting the next load shows; the inline script in `index.html` reads and removes it. */
export const SPLASH_GREETING_KEY = "mfSplashGreeting";

/**
 * Asks the splash of the reload right after a sign-in to greet the account. The time lets the inline script drop an
 * entry whose reload never reached the page.
 * @param name Name to greet.
 */
export const rememberSplashGreeting = (name: string): void => {
  try {
    sessionStorage.setItem(
      SPLASH_GREETING_KEY,
      JSON.stringify({ name, at: Date.now() })
    );
  } catch {
    // Without sessionStorage the splash keeps its usual text.
  }
};

/**
 * Reads the name the static splash of this page load greets.
 * @returns The name, or `null` for an ordinary load.
 */
export const getSplashGreetingName = (): string | null =>
  window.__mfSplashGreeting ?? null;
