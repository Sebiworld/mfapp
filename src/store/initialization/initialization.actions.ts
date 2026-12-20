import { authStoreActions } from "../auth/auth.actions";
import { configurationStoreActions } from "../configuration/configuration.actions";
import { useGlobalStore } from "../global.store";
import { pagesStoreActions } from "../pages/pages.actions";
import { pageUnlocksStoreActions } from "../pageUnlocks/pageUnlocks.actions";
import { projectRolesStoreActions } from "../projectRoles/projectRoles.actions";
import { projectsStoreActions } from "../projects/projects.actions";

const registerUninitializedPart = (key: string) =>
  useGlobalStore.setState((state) => {
    if (typeof state.intializedParts !== "object") {
      state.intializedParts = {};
    }
    state.intializedParts[key] = false;
    return state;
  });

const setPartInitialized = (key: string) =>
  useGlobalStore.setState((state) => {
    if (typeof state.intializedParts !== "object") {
      state.intializedParts = {};
    }

    state.intializedParts[key] = true;

    return state;
  });

/**
 * Records whether the stored login could not be checked because the backend was not reachable.
 * @param value `true` keeps the stored login's data hidden (see `AuthGate`).
 */
const setStoredLoginUnreachable = (value: boolean): void => {
  useGlobalStore.setState((state) => {
    state.storedLoginUnreachable = value;
    return state;
  });
};

const setDidReceiveWelcomeMessage = (value: boolean) => {
  useGlobalStore.setState((state) => {
    state.didReceiveWelcomeMessage = value;
    return state;
  });
};

const setAreCookiesAllowed = (value: boolean | null) => {
  useGlobalStore.setState((state) => {
    state.areCookiesAllowed = value;
    return state;
  });
};

/**
 * Removes all data loaded for the current session and starts a new session version, so views holding such data
 * start over (see `sessionVersion`).
 * @param includeAuth `false` keeps tokens and user (login, where they already belong to the new session).
 */
const resetApp = (includeAuth?: boolean): void => {
  configurationStoreActions.resetSlice();
  pagesStoreActions.resetSlice();
  projectsStoreActions.resetSlice();
  projectRolesStoreActions.resetSlice();

  // Last, so a view waiting for the stored login to be checked (`AuthGate`) never opens on data still in the store.
  if (includeAuth !== false) {
    authStoreActions.resetSlice();
    pageUnlocksStoreActions.removeSignedInPageUnlocks();
  }

  useGlobalStore.setState((state) => {
    state.sessionVersion = (state.sessionVersion ?? 0) + 1;
    return state;
  });
};

export const initializationStoreActions = {
  registerUninitializedPart,
  setPartInitialized,
  setStoredLoginUnreachable,
  setDidReceiveWelcomeMessage,
  setAreCookiesAllowed,
  resetApp,
};
