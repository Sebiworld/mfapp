import { useEffect, useRef } from "react";
import { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import {
  clearSessionTraces,
  endAccountSession,
} from "@api/session/accountSession";
import { hasStoredLogin } from "@src/store/auth/auth.selectors";
import { useGlobalStore } from "@src/store/global.store";
import { onTabSessionStorageBlocked } from "@src/store/tabSession/tabSession";
import { useReset } from "./useReset";

interface BlockedSessionHelpers {
  t: TFunction;
  reinitialize: () => Promise<void>;
}

/**
 * Ends the session in memory once the browser blocks the storage during the visit, and says why: without storage
 * the tab can neither keep a login across a reload nor tell the other tabs about it.
 * @param helpers Translation and the loader of the app data.
 */
const endBlockedSession = async ({
  t,
  reinitialize,
}: BlockedSessionHelpers): Promise<void> => {
  const wasSignedIn = hasStoredLogin(useGlobalStore.getState());

  // The storage counts as unusable by now, so this only resets the memory.
  endAccountSession(true);
  clearSessionTraces();
  await reinitialize();

  toast.warning(
    <>
      <strong>{t("auth.storage-blocked-heading")}</strong>
      <br />
      {wasSignedIn
        ? t("auth.storage-blocked-text-signed-in")
        : t("auth.storage-blocked-text")}
    </>
  );
};

/** Lets the tab end its session with a notice when the browser starts blocking the storage during the visit. */
export const useStorageBlockedReset = (): void => {
  const { t } = useTranslation();
  const { reinitialize } = useReset();
  const helpers = useRef<BlockedSessionHelpers>({ t, reinitialize });

  useEffect(() => {
    helpers.current = { t, reinitialize };
  }, [t, reinitialize]);

  useEffect(() => {
    onTabSessionStorageBlocked(() => {
      void endBlockedSession(helpers.current);
    });

    return () => {
      onTabSessionStorageBlocked(null);
    };
  }, []);
};
