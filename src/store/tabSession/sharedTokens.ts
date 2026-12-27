import { parseJson } from "@utils/functions/parseJson";

/**
 * localStorage key of the tokens the last renewal received. Unlike the persisted store, which every tab writes with
 * its whole state, only the tab that renewed writes it: it stays the newest pair even when an older tab writes the
 * store afterwards.
 */
export const SHARED_TOKENS_KEY = "mfAuthTokens";

/** Tokens of a renewal together with the account session they belong to. */
export interface SharedTokens {
  session: string;
  accessToken: string;
  refreshToken: string;
}

/**
 * Reads the stored value as it is.
 * @returns The raw value, or `null` when there is none or the storage cannot be read.
 */
const readRawSharedTokens = (): string | null => {
  try {
    return localStorage.getItem(SHARED_TOKENS_KEY);
  } catch {
    return null;
  }
};

/**
 * Parses a stored value.
 * @param raw Raw value.
 * @returns The tokens, or `null` when the value has another shape.
 */
const parseSharedTokens = (raw: string | null): SharedTokens | null => {
  const value = parseJson(raw) as Partial<SharedTokens> | undefined;

  if (
    typeof value?.session === "string" &&
    typeof value.accessToken === "string" &&
    typeof value.refreshToken === "string" &&
    value.accessToken &&
    value.refreshToken
  ) {
    return {
      session: value.session,
      accessToken: value.accessToken,
      refreshToken: value.refreshToken,
    };
  }

  return null;
};

/**
 * Reads the expiry of a JWT. The backend moves a refresh token's expiry forward with every renewal, so of two refresh
 * tokens of the same login the one that expires later is the newer one.
 * @param token The token.
 * @returns The expiry in seconds, or `null` when the token is no JWT with an expiry.
 */
const readTokenExpiry = (token: string): number | null => {
  const payload = token.split(".")[1];

  if (!payload) {
    return null;
  }

  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "="
    );
    const claims = parseJson(atob(padded)) as { exp?: unknown } | undefined;

    return typeof claims?.exp === "number" ? claims.exp : null;
  } catch {
    return null;
  }
};

/**
 * Tells whether a tab should take over a shared refresh token instead of its own. The shared one wins unless the
 * own one is shown to be newer: a tab of older app code renews without sharing, so the store can hold a newer pair
 * than the shared key.
 * @param shared Refresh token of the shared pair.
 * @param own Refresh token the tab holds.
 * @returns `true` when the shared token differs and is not older.
 */
export const shouldTakeOverSharedToken = (
  shared: string,
  own: string | undefined
): boolean => {
  if (shared === own) {
    return false;
  }

  const sharedExpiry = readTokenExpiry(shared);
  const ownExpiry = own ? readTokenExpiry(own) : null;

  return (
    sharedExpiry === null || ownExpiry === null || sharedExpiry >= ownExpiry
  );
};

/** Raw value this tab has last written or taken over; a different stored value comes from another tab. */
let knownRaw = readRawSharedTokens();
/** Puts tokens of another tab into this tab's store (see `onSharedTokensChanged`). */
let changeHandler: ((tokens: SharedTokens) => boolean) | null = null;

/**
 * Returns the tokens the last renewal of an account session stored.
 * @param session Account session the tokens must belong to; tokens of another session are ignored.
 * @returns The tokens, or `null` when there are none for this session.
 */
export const readSharedTokens = (
  session: string | null
): SharedTokens | null => {
  const tokens = parseSharedTokens(readRawSharedTokens());

  return tokens && session !== null && tokens.session === session
    ? tokens
    : null;
};

/**
 * Stores the tokens of a renewal for all tabs. Without usable storage there are no other tabs to tell.
 * @param tokens Tokens and the account session they belong to.
 */
export const writeSharedTokens = (tokens: SharedTokens): void => {
  const raw = JSON.stringify(tokens);

  try {
    localStorage.setItem(SHARED_TOKENS_KEY, raw);
    knownRaw = raw;
  } catch {
    // Storage unusable: nothing is shared then.
  }
};

/**
 * Removes stored tokens that do not belong to the given account session (left behind when a renewal finished while
 * another tab ended the session), so no copy of an ended session's tokens stays on the device.
 * @param session Current account session of the browser.
 */
export const removeForeignSharedTokens = (session: string | null): void => {
  const raw = readRawSharedTokens();

  if (raw === null || session === null) {
    return;
  }

  if (parseSharedTokens(raw)?.session !== session) {
    removeSharedTokens();
  }
};

/** Removes the stored tokens, so no copy of an ended session's tokens stays behind. */
export const removeSharedTokens = (): void => {
  try {
    localStorage.removeItem(SHARED_TOKENS_KEY);
  } catch {
    // Storage unusable: there is nothing stored either.
  }

  knownRaw = null;
};

/**
 * Sets how tokens another tab stored get into this tab's store.
 * @param handler Takes the tokens over; returns `true` when it changed (and so wrote) the store.
 */
export const onSharedTokensChanged = (
  handler: ((tokens: SharedTokens) => boolean) | null
): void => {
  changeHandler = handler;
};

/**
 * Takes the tokens over that another tab stored since this tab last looked, when they belong to this tab's account
 * session.
 * @param session Account session of this tab.
 * @returns `true` when the handler took them over and wrote the store with them.
 */
export const takeOverChangedSharedTokens = (
  session: string | null
): boolean => {
  const raw = readRawSharedTokens();

  if (raw === knownRaw) {
    return false;
  }

  knownRaw = raw;
  const tokens = parseSharedTokens(raw);

  if (!tokens || session === null || tokens.session !== session) {
    return false;
  }

  return changeHandler?.(tokens) ?? false;
};

/** Follows the storage as it is now; for tests that clear the storage between runs. */
export const resetSharedTokensTracking = (): void => {
  knownRaw = readRawSharedTokens();
};
