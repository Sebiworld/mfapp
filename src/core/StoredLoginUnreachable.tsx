import { FC, useCallback, useEffect, useRef, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useAuthApi } from "@api/hooks/useAuthApi";
import { useReset } from "@api/hooks/useReset";
import { useGlobalStore } from "@src/store/global.store";
import { hasStoredLogin } from "@src/store/auth/auth.selectors";
import { storedLoginUnreachableStyles } from "./storedLoginUnreachable.styles";

/**
 * Shown instead of the app shell while a stored login cannot be checked because the backend is out of reach. The
 * stored data stays hidden and stored. A retry checks the login again; once confirmed, the parts that could not load
 * offline are loaded again (a rejected login resets the app itself and starts as guest). The check also runs by
 * itself when the browser reports that it is online again.
 */
export const StoredLoginUnreachable: FC = () => {
  const { t } = useTranslation();
  const { initialize: checkStoredLogin } = useAuthApi();
  const { reinitialize } = useReset();
  const [isRetrying, setIsRetrying] = useState(false);
  // One check at a time, whether started by the button or by the browser coming online.
  const isRetryingRef = useRef(false);

  const retry = useCallback(async (): Promise<void> => {
    if (isRetryingRef.current) {
      return;
    }

    isRetryingRef.current = true;
    setIsRetrying(true);

    try {
      await checkStoredLogin();

      const state = useGlobalStore.getState();
      if (!state.storedLoginUnreachable && hasStoredLogin(state)) {
        await reinitialize();
      }
    } finally {
      isRetryingRef.current = false;
      setIsRetrying(false);
    }
  }, [checkStoredLogin, reinitialize]);

  // Listens only while the notice is shown.
  useEffect(() => {
    const onOnline = (): void => {
      void retry();
    };

    window.addEventListener("online", onOnline);

    return () => window.removeEventListener("online", onOnline);
  }, [retry]);

  return (
    <Box
      sx={storedLoginUnreachableStyles}
      role="alert"
      data-testid="stored-login-unreachable"
    >
      <Typography variant="h4" component="h1">
        {t("auth.unreachable-heading")}
      </Typography>
      <Typography variant="body1">{t("auth.unreachable-text")}</Typography>
      <Button
        variant="contained"
        onClick={() => void retry()}
        loading={isRetrying}
        loadingPosition="start"
      >
        {t("auth.unreachable-retry")}
      </Button>
    </Box>
  );
};
