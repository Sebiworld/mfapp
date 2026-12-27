import { parseJson } from "./parseJson";

/** sessionStorage key of a notice the reloaded tab shows; sessionStorage belongs to the tab and survives a reload. */
const PENDING_TOAST_KEY = "mfPendingToast";

/** Notice to show after a reload. */
export interface PendingToast {
  type: "success" | "warning" | "error";
  message: string;
}

/**
 * Reloads the tab completely. Unlike a reset of the store this also empties the component state, in-memory caches
 * and the console of the tab.
 * @param pendingToast Notice the reloaded tab shows (see `takePendingToast`).
 */
export const reloadApp = (pendingToast?: PendingToast): void => {
  if (pendingToast) {
    try {
      sessionStorage.setItem(PENDING_TOAST_KEY, JSON.stringify(pendingToast));
    } catch {
      // Without sessionStorage the notice is lost; the reload matters more.
    }
  }

  window.location.reload();
};

/**
 * Returns the notice left by `reloadApp` and removes it, so it is shown once.
 * @returns The notice, or `null` when there is none or it has another shape.
 */
export const takePendingToast = (): PendingToast | null => {
  let raw: string | null = null;

  try {
    raw = sessionStorage.getItem(PENDING_TOAST_KEY);
    sessionStorage.removeItem(PENDING_TOAST_KEY);
  } catch {
    return null;
  }

  const value = parseJson(raw) as Partial<PendingToast> | undefined;

  if (
    (value?.type === "success" ||
      value?.type === "warning" ||
      value?.type === "error") &&
    typeof value.message === "string"
  ) {
    return { type: value.type, message: value.message };
  }

  return null;
};
