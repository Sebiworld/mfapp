import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import { createJSONStorage, devtools, persist } from "zustand/middleware";
import {
  createInitializationSlice,
  InitializationSlice,
} from "./initialization/initialization.store";
import { AuthSlice, createAuthSlice } from "./auth/auth.store";
import { createPagesSlice, PagesSlice } from "./pages/pages.store";
import { createProjectsSlice, ProjectsSlice } from "./projects/projects.store";
import {
  ConfigurationSlice,
  createConfigurationSlice,
} from "./configuration/configuration.store";
import {
  createProjectRolesSlice,
  ProjectRolesSlice,
} from "./projectRoles/projectRoles.store";
import {
  createPageUnlocksSlice,
  PageUnlocksSlice,
} from "./pageUnlocks/pageUnlocks.store";
import {
  getOwnTabSession,
  getTabSessionStorage,
  PERSISTED_STORE_KEY,
} from "./tabSession/tabSession";

/**
 * Raised whenever the persisted shape changes in a way `migratePersistedStore` or `mergePersistedStore` has to
 * handle. Version 2 writes the tab session with the state (`tabSession`); earlier states have none and count once as
 * written in another session.
 */
const PERSISTED_STORE_VERSION = 2;

/** State keys that live only for the current page load. */
const UNPERSISTED_KEYS = [
  "intializedParts",
  "sessionVersion",
  "storedLoginUnreachable",
];

/** Persisted state together with the tab session it was written in. */
interface PersistedStoreState extends Partial<GlobalStore> {
  tabSession?: string | null;
}

/**
 * Brings a persisted store of an earlier app version into the current shape.
 * Version 0 stored pages without `locked`: such a copy may hold the full content of a page that is password
 * protected by now, and it would be shown until the new answer arrives. These copies are dropped.
 * @param persisted Persisted state as read from storage.
 * @param version Version the state was written with.
 * @returns The state to merge into the store.
 */
export const migratePersistedStore = (
  persisted: unknown,
  version: number
): Partial<GlobalStore> => {
  const state = { ...((persisted ?? {}) as Partial<GlobalStore>) };

  if (version < 1 && state.pages) {
    state.pages = Object.fromEntries(
      Object.entries(state.pages).filter(
        ([, page]) => typeof page?.locked === "boolean"
      )
    );
  }

  return state;
};

/**
 * Keeps of a persisted state only what belongs to this tab's account session. A state written in another session
 * (a tab of another process that wrote after a logout, a tab still running older code, a store from before the
 * session was written) may hold data and tokens of a previous account: only the settings of the device stay
 * (cookie choice, welcome message, keys of pages opened with a password while signed out), like after a logout.
 * @param persisted Persisted state after `migratePersistedStore`.
 * @param current State of the freshly created store.
 * @returns The state to start with.
 */
export const mergePersistedStore = (
  persisted: unknown,
  current: GlobalStore
): GlobalStore => {
  const { tabSession, ...state } = (persisted ?? {}) as PersistedStoreState;

  if (tabSession === getOwnTabSession()) {
    return { ...current, ...state };
  }

  const pageUnlocks = Object.fromEntries(
    Object.entries(state.pageUnlocks ?? {}).filter(
      ([, unlock]) => !unlock?.signedIn && unlock?.source !== "account"
    )
  );

  return {
    ...current,
    areCookiesAllowed: state.areCookiesAllowed ?? current.areCookiesAllowed,
    didReceiveWelcomeMessage:
      state.didReceiveWelcomeMessage ?? current.didReceiveWelcomeMessage,
    pageUnlocks,
  };
};

export type GlobalStore = InitializationSlice &
  AuthSlice &
  PagesSlice &
  ProjectsSlice &
  ProjectRolesSlice &
  ConfigurationSlice &
  PageUnlocksSlice;

/**
 * Connects the store to the Redux DevTools in development only. Their history keeps every state of the visit, also
 * the data of an account that has logged out since. Outside development the middleware is left out of the bundle.
 */
const devtoolsInDevelopment = (
  import.meta.env.DEV ? devtools : (initializer: unknown) => initializer
) as typeof devtools; // the pass-through keeps the store type of `devtools`, it only skips the connection

export const useGlobalStore = create<GlobalStore>()(
  devtoolsInDevelopment(
    persist(
      immer((...a) => ({
        ...createInitializationSlice(...a),
        ...createAuthSlice(...a),
        ...createPagesSlice(...a),
        ...createProjectsSlice(...a),
        ...createProjectRolesSlice(...a),
        ...createConfigurationSlice(...a),
        ...createPageUnlocksSlice(...a),
      })),
      {
        name: PERSISTED_STORE_KEY,
        // A browser that blocks the storage gets none: the store then lives in memory only.
        storage: createJSONStorage(getTabSessionStorage),
        version: PERSISTED_STORE_VERSION,
        migrate: migratePersistedStore,
        merge: mergePersistedStore,
        partialize: (state): PersistedStoreState => ({
          ...Object.fromEntries(
            Object.entries(state).filter(
              ([key]) => !UNPERSISTED_KEYS.includes(key)
            )
          ),
          tabSession: getOwnTabSession(),
        }),
      }
    )
  )
);
