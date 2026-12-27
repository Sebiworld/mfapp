import { ReactElement, useState } from "react";
import { Alert, Box, Button } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useAccountApi } from "@api/hooks/useAccountApi";
import { toFormMessage } from "../shared/toFormMessage";
import { AccountDialog } from "./AccountDialog";

export interface SessionsSectionProps {
  /** Tells the page where it goes once the account is signed out; `null` when it stays signed in. */
  onLeaving: (path: string | null) => void;
}

/**
 * Signs the account out on every device, after a question.
 * @param onLeaving Told before the session ends.
 * @returns The button with its dialog.
 */
export const SessionsSection = ({
  onLeaving,
}: SessionsSectionProps): ReactElement => {
  const { t } = useTranslation();
  const { logoutAll } = useAccountApi();
  const [isOpen, setIsOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const ask = (): void => {
    setError(null);
    setIsOpen(true);
  };

  const signOut = async (): Promise<void> => {
    // The dialog stays clickable while it fades out.
    if (!isOpen) {
      return;
    }

    setError(null);
    setIsBusy(true);
    onLeaving("/");
    const result = await logoutAll("/");

    if (result.status !== "ok" && result.status !== "signed_out") {
      onLeaving(null);
      setError(toFormMessage(result, t));
    }

    setIsBusy(false);
  };

  return (
    <>
      <Button
        className="account-button account-action"
        color="inherit"
        onClick={ask}
      >
        {t("account.sessions.open")}
      </Button>

      <AccountDialog
        open={isOpen}
        isBusy={isBusy}
        onClose={() => setIsOpen(false)}
        title={t("account.sessions.confirm_title")}
        text={t("account.sessions.text")}
      >
        {error && <Alert severity="error">{error}</Alert>}

        <Box className="account-dialog-actions">
          <Button
            className="account-button"
            variant="contained"
            color="primary"
            loading={isBusy}
            onClick={signOut}
          >
            {t("account.sessions.submit")}
          </Button>
          <Button
            className="account-button"
            color="inherit"
            disabled={isBusy}
            onClick={() => setIsOpen(false)}
          >
            {t("account.action.cancel")}
          </Button>
        </Box>
      </AccountDialog>
    </>
  );
};
