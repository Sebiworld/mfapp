import { ReactElement, useState } from "react";
import { Button, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Link as RouterLink, useNavigate, useSearchParams } from "react-router";
import { MFApi } from "@api/axios/mfApi";
import { useAuthApi } from "@api/hooks/useAuthApi";
import { useGlobalStore } from "@src/store/global.store";
import { hasStoredLogin } from "@src/store/auth/auth.selectors";
import { getApiError, isThrottled } from "@utils/functions/getApiError";
import { AccountPageShell } from "../shared/AccountPageShell";
import { NewPasswordFailure, NewPasswordForm } from "../shared/NewPasswordForm";

const LOGIN_PATH = "/anmelden";

/**
 * Sets a new password with the token of the reset mail. This signs out every device, so a signed-in visitor lands
 * on the login page.
 * @returns The password form, the confirmation, or the hint that the link cannot be used.
 */
export const PasswordResetPage = (): ReactElement => {
  const { t } = useTranslation();
  const { signOutByRevocation } = useAuthApi();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [outcome, setOutcome] = useState<"invalid_link" | "done" | null>(null);

  const submit = async (
    password: string
  ): Promise<NewPasswordFailure | void> => {
    const reset = (): Promise<unknown> =>
      MFApi.resetPassword({ token: token ?? "", password });
    // The reset revokes every token, so a signed-in visitor is signed out in the same step.
    const isSignedIn = hasStoredLogin(useGlobalStore.getState());

    try {
      if (isSignedIn) {
        await signOutByRevocation(
          reset,
          LOGIN_PATH,
          t("account.reset.signed_out")
        );
      } else {
        await reset();
      }
    } catch (error) {
      const apiError = getApiError(error);

      if (apiError.errorcode === "token_invalid") {
        setOutcome("invalid_link");
        return;
      }

      if (apiError.fields.password) {
        return { field: apiError.fields.password };
      }

      return {
        message: t(
          isThrottled(apiError) ? "account.too_many_requests" : "account.failed"
        ),
      };
    }

    if (isSignedIn) {
      navigate(LOGIN_PATH, { replace: true });
      return;
    }

    setOutcome("done");
  };

  if (outcome === "done") {
    return (
      <AccountPageShell title={t("account.reset.done_title")}>
        <Typography>{t("account.reset.done_text")}</Typography>
        <Button
          className="account-button"
          variant="contained"
          color="primary"
          component={RouterLink}
          to={LOGIN_PATH}
        >
          {t("account.reset.to_login")}
        </Button>
      </AccountPageShell>
    );
  }

  if (!token || outcome === "invalid_link") {
    return (
      <AccountPageShell title={t("account.link_invalid.title")}>
        <Typography>{t("account.link_invalid.text")}</Typography>
        <Button
          className="account-button"
          variant="contained"
          color="primary"
          component={RouterLink}
          to="/passwort-vergessen"
        >
          {t("account.link_invalid.request_new")}
        </Button>
      </AccountPageShell>
    );
  }

  return (
    <AccountPageShell title={t("account.reset.title")}>
      <Typography>{t("account.reset.text")}</Typography>
      <NewPasswordForm
        submitLabel={t("account.reset.submit")}
        onSubmit={submit}
      />
    </AccountPageShell>
  );
};
