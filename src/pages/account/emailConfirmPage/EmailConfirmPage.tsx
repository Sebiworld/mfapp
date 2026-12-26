import { ReactElement, useState } from "react";
import { Alert, Button, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Link as RouterLink, useSearchParams } from "react-router";
import { MFApi } from "@api/axios/mfApi";
import { useAuthApi } from "@api/hooks/useAuthApi";
import { useGlobalStore } from "@src/store/global.store";
import { hasStoredLogin } from "@src/store/auth/auth.selectors";
import { getApiError } from "@utils/functions/getApiError";
import { logRequestError } from "@utils/functions/logRequestError";
import { AccountPageShell } from "../shared/AccountPageShell";

type Outcome = "done" | "invalid_link" | "failed";

/**
 * Makes a new e-mail address valid with the link of the mail; works without being signed in. The visitor confirms
 * with a button: mail scanners open links, which alone must not change anything.
 * @returns The button, the result, or the hint that the link cannot be used.
 */
export const EmailConfirmPage = (): ReactElement => {
  const { t } = useTranslation();
  const { loadUser } = useAuthApi();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [isSending, setIsSending] = useState(false);

  const confirm = async (): Promise<void> => {
    setIsSending(true);
    setOutcome(null);

    try {
      await MFApi.confirmEmailChange({ token: token ?? "" });
    } catch (error) {
      const isUnusable = getApiError(error).errorcode === "token_invalid";

      if (!isUnusable) {
        logRequestError("Error while confirming the address:", error);
      }

      setOutcome(isUnusable ? "invalid_link" : "failed");
      setIsSending(false);
      return;
    }

    setOutcome("done");

    // The signed-in account shows its address, maybe the one that was just replaced.
    if (hasStoredLogin(useGlobalStore.getState())) {
      await loadUser();
    }
  };

  const toAccount = (
    <Button
      className="account-button"
      variant="contained"
      color="primary"
      component={RouterLink}
      to="/konto"
    >
      {t("account.email_confirm.to_account")}
    </Button>
  );

  if (!token || outcome === "invalid_link") {
    return (
      <AccountPageShell title={t("account.link_invalid.title")}>
        <Typography>{t("account.link_invalid.text")}</Typography>
        {toAccount}
      </AccountPageShell>
    );
  }

  if (outcome === "done") {
    return (
      <AccountPageShell title={t("account.email_confirm.done_title")}>
        <Typography>{t("account.email_confirm.done_text")}</Typography>
        {toAccount}
      </AccountPageShell>
    );
  }

  return (
    <AccountPageShell title={t("account.email_confirm.title")}>
      <Typography>{t("account.email_confirm.text")}</Typography>
      {outcome === "failed" && (
        <Alert severity="error">{t("account.failed")}</Alert>
      )}
      <Button
        className="account-button"
        variant="contained"
        color="primary"
        loading={isSending}
        onClick={confirm}
      >
        {t("account.email_confirm.submit")}
      </Button>
    </AccountPageShell>
  );
};
