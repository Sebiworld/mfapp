import { StateStorage } from "zustand/middleware";
import { reloadApp } from "@utils/functions/reloadApp";
import {
  removeForeignSharedTokens,
  removeSharedTokens,
  resetSharedTokensTracking,
  SHARED_TOKENS_KEY,
  takeOverChangedSharedTokens,
} from "./sharedTokens";

/**
 * localStorage key of the account session all tabs of the browser share. It gets a new value whenever a tab logs
 * in, logs out or switches the account.
 */
export const TAB_SESSION_KEY = "mfSession";

/** localStorage key of the persisted store. */
export const PERSISTED_STORE_KEY = "mfStore";

/** Session of a browser whose account has not changed since the key was introduced. */
const INITIAL_SESSION = "initial";

/**
 * Reads the shared session from the storage.
 * @returns The shared session, or `null` when the storage cannot be read.
 */
const readSharedSession = (): string | null => {
  try {
    return localStorage.getItem(TAB_SESSION_KEY) ?? INITIAL_SESSION;
  } catch {
    return null;
  }
};

/** Session this tab was loaded with or started itself. */
let ownSession = readSharedSession();

removeForeignSharedTokens(ownSession);
/** Set once another tab has changed the account; the tab is reloading then. */
let isOutdated = false;
/** Ends the session in memory when the storage gets blocked during the visit (see `onTabSessionStorageBlocked`). */
let storageBlockedHandler: (() => void) | null = null;

/**
 * Returns the session this tab belongs to; the persisted store is written with it (see `global.store.ts`).
 * @returns The session id, or `null` when the storage cannot be read.
 */
export const getOwnTabSession = (): string | null => ownSession;

/**
 * Tells whether this tab can use the localStorage. A browser that blocks it (e.g. all cookies blocked) throws on
 * every access: the app then runs without persisted store and without tab sessions, and a reload would lose
 * everything held in memory, tokens included.
 * @returns `false` when the storage could not be read when the tab was loaded or has been blocked since.
 */
export const isTabSessionStorageUsable = (): boolean => ownSession !== null;

/**
 * Creates a value no other tab can have chosen.
 * @returns A random session id.
 */
const createSessionId = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/**
 * Tells whether this tab still belongs to the account session of the browser. Once another tab has changed the
 * account, this tab is reloaded: its memory holds data of the previous account, and `persist` would write all of
 * it (tokens included) back into the store on its next state change.
 * @returns `true` while this tab may write the persisted store.
 */
export const isTabSessionCurrent = (): boolean => {
  if (isOutdated) {
    return false;
  }

  const sharedSession = readSharedSession();

  if (sharedSession === ownSession) {
    return true;
  }

  // The browser blocks the storage since this tab was loaded: a reload would only end the login without a word.
  // The tab goes on without storage, and the handler ends the session in memory with a notice.
  if (sharedSession === null && storageBlockedHandler) {
    ownSession = null;
    setTimeout(storageBlockedHandler, 0);

    return false;
  }

  isOutdated = true;
  reloadApp();

  return false;
};

/**
 * Sets what happens when the browser starts blocking the storage during the visit. It runs once, outside the state
 * change that noticed it; from then on the tab works as one loaded without storage.
 * @param handler Ends the session in memory and tells the user; `null` removes it (a reload follows then).
 */
export const onTabSessionStorageBlocked = (
  handler: (() => void) | null
): void => {
  storageBlockedHandler = handler;
};

/**
 * Starts a new account session for all tabs (login, logout, account switch). Every other tab reloads and starts
 * from what this tab stores next. Call it before the store of the new session is written.
 */
export const startNewTabSession = (): void => {
  const nextSession = createSessionId();

  // The tokens of the ending session must not stay behind in a second place.
  removeSharedTokens();

  try {
    localStorage.setItem(TAB_SESSION_KEY, nextSession);
    ownSession = nextSession;
    return;
  } catch {
    // Usually a full storage: the store of the ending session is dropped anyway and makes room below.
  }

  try {
    localStorage.removeItem(PERSISTED_STORE_KEY);
    localStorage.setItem(TAB_SESSION_KEY, nextSession);
    ownSession = nextSession;
  } catch {
    // Storage unusable: `persist` cannot write either, so there is nothing to keep apart.
  }
};

/**
 * Storage for `persist`: writes only while this tab belongs to the current account session, and never writes older
 * tokens over the ones another tab has renewed meanwhile.
 */
export const tabSessionStorage: StateStorage = {
  getItem: (name) => localStorage.getItem(name),
  setItem: (name, value) => {
    if (!isTabSessionStorageUsable() || !isTabSessionCurrent()) {
      return;
    }

    // Taking the newer tokens over writes the whole state again with them; this older value must not follow it.
    if (
      name === PERSISTED_STORE_KEY &&
      takeOverChangedSharedTokens(ownSession)
    ) {
      return;
    }

    localStorage.setItem(name, value);
  },
  removeItem: (name) => {
    if (isTabSessionStorageUsable() && isTabSessionCurrent()) {
      localStorage.removeItem(name);
    }
  },
};

/**
 * Returns the storage `persist` writes through. `createJSONStorage` runs without storage when this throws.
 * @returns The storage of the tab session.
 * @throws When the browser blocks the localStorage.
 */
export const getTabSessionStorage = (): StateStorage => {
  if (!isTabSessionStorageUsable()) {
    throw new Error("localStorage is not available");
  }

  return tabSessionStorage;
};

/**
 * Reloads this tab as soon as another tab changes the account, also while this tab is idle, and takes over the tokens
 * another tab has renewed. The browser reports changes of the localStorage only to the other tabs, so the tab that
 * changed the account is not affected. A tab restored from the back-forward cache missed those reports and checks the
 * session when it is shown again.
 * @returns Function that removes the listeners again.
 */
export const installTabSessionSync = (): (() => void) => {
  // Without storage there is no shared session to follow.
  if (!isTabSessionStorageUsable()) {
    return () => {};
  }

  const onStorage = (event: StorageEvent): void => {
    if (event.storageArea && event.storageArea !== localStorage) {
      return;
    }

    if (event.key === SHARED_TOKENS_KEY) {
      if (isTabSessionCurrent()) {
        takeOverChangedSharedTokens(ownSession);
      }

      return;
    }

    // `key` is `null` when another tab cleared the whole storage.
    if (event.key !== null && event.key !== TAB_SESSION_KEY) {
      return;
    }

    isTabSessionCurrent();
  };

  const onPageShow = (event: PageTransitionEvent): void => {
    if (event.persisted) {
      isTabSessionCurrent();
    }
  };

  window.addEventListener("storage", onStorage);
  window.addEventListener("pageshow", onPageShow);

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pageshow", onPageShow);
  };
};

/** Lets this tab follow the storage as it is now; for tests that clear the storage between runs. */
export const resetTabSession = (): void => {
  ownSession = readSharedSession();
  isOutdated = false;
  storageBlockedHandler = null;
  resetSharedTokensTracking();
};
