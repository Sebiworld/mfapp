import { clearNextPerformancesPrefetch } from "@api/prefetch/nextPerformancesPrefetch";
import { clearProjectDetailsPrefetch } from "@api/prefetch/projectDetailsPrefetch";
import { initializationStoreActions } from "@src/store/initialization/initialization.actions";
import {
  isTabSessionStorageUsable,
  startNewTabSession,
} from "@src/store/tabSession/tabSession";
import { PendingToast, reloadApp } from "@utils/functions/reloadApp";
import { toast } from "react-toastify";

/**
 * Removes all data loaded for the current session from the store and the shared in-memory requests.
 * @param includeAuth `false` keeps tokens and user (they already belong to the new session).
 */
export const discardSessionData = (includeAuth?: boolean): void => {
  // The shared requests were sent with the previous session's credentials.
  clearNextPerformancesPrefetch();
  clearProjectDetailsPrefetch();

  initializationStoreActions.resetApp(includeAuth);
};

/**
 * Ends the account session in every tab (logout, switch to another account): starts a new tab session, so the
 * other tabs reload and cannot write their state back, stores the emptied state and reloads this tab too. The
 * reload also clears what the store does not hold (component state, caches, console).
 * A browser that blocks the storage keeps nothing across a reload, not even the tokens of a login: there this tab
 * only drops the session data in memory, and the caller loads the app data again and shows the notice itself.
 * @param includeAuth `false` keeps tokens and user (an account switch, where they belong to the new account).
 * @param pendingToast Notice the reloaded tab shows.
 * @returns `true` when the tab reloads, `false` when it only reset its memory.
 */
export const endAccountSession = (
  includeAuth?: boolean,
  pendingToast?: PendingToast
): boolean => {
  if (!isTabSessionStorageUsable()) {
    discardSessionData(includeAuth);
    return false;
  }

  startNewTabSession();
  discardSessionData(includeAuth);
  reloadApp(pendingToast);

  return true;
};

/**
 * Removes what a reload would clear but a reset in memory leaves: open notices and the console, which may show
 * names and data of the ended session. Only for a session that ends without a reload.
 */
export const clearSessionTraces = (): void => {
  toast.dismiss();
  console.clear();
};
