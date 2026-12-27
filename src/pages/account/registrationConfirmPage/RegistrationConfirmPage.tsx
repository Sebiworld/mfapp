import { ReactElement, useState } from "react";
import { Box, Button, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Link as RouterLink, useNavigate, useSearchParams } from "react-router";
import { useAuthApi } from "@api/hooks/useAuthApi";
import { useGlobalStore } from "@src/store/global.store";
import { selectCurrentUser } from "@src/store/auth/auth.selectors";
import { selectIsRegistrationActivated } from "@src/store/configuration/configuration.selectors";
import { AccountPageShell } from "../shared/AccountPageShell";
import { NewPasswordFailure, NewPasswordForm } from "../shared/NewPasswordForm";
import { ResendRegistration } from "../shared/ResendRegistration";

/** Address of the page once the token is used: the reloaded tab welcomes the new account there. */
const CONFIRM_PATH = "/registrieren/bestaetigen";

/**
 * Sets the password of a new account with the token of the confirmation mail, which creates the account and signs
 * in. Works while the registration is switched off, for mails sent before.
 * @returns The password form, the welcome, or the hint that the link cannot be used.
 */
export const RegistrationConfirmPage = (): ReactElement => {
  const { t } = useTranslation();
  const { confirmRegistration } = useAuthApi();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const user = useGlobalStore(selectCurrentUser);
  const isRegistrationActivated = useGlobalStore(selectIsRegistrationActivated);
  const [outcome, setOutcome] = useState<"invalid_link" | "created" | null>(
    null
  );

  const submit = async (
    password: string
  ): Promise<NewPasswordFailure | void> => {
    const result = await confirmRegistration(
      token ?? "",
      password,
      CONFIRM_PATH
    );

    switch (result.status) {
      case "ok":
        // The used token leaves the address also where the tab does not reload.
        navigate(CONFIRM_PATH, { replace: true });
        return;
      case "invalid_link":
      case "created":
        setOutcome(result.status);
        return;
      case "invalid_password":
        return { field: result.code };
      case "throttled":
        return { message: t("account.too_many_requests") };
      case "failed":
        return { message: t("account.failed") };
    }
  };

  if (!token && user?.isLoggedIn) {
    return (
      <AccountPageShell
        title={t("account.confirm.welcome", {
          name: user.first_name || user.name,
        })}
      >
        {/* The address shows which account the link has signed in to. */}
        {user.email ? (
          <>
            <Typography>{t("account.confirm.active_text")}</Typography>
            <Typography className="account-text">
              {t("account.confirm.signed_in_as", { email: user.email })}
            </Typography>
          </>
        ) : (
          <Typography>{t("account.confirm.welcome_text")}</Typography>
        )}
        <Box className="account-form">
          <Button
            className="account-button"
            variant="contained"
            color="primary"
            component={RouterLink}
            to="/konto"
          >
            {t("account.confirm.to_account")}
          </Button>
          <Button
            className="account-button"
            variant="outlined"
            color="primary"
            component={RouterLink}
            to="/"
          >
            {t("account.confirm.to_home")}
          </Button>
        </Box>
      </AccountPageShell>
    );
  }

  if (outcome === "created") {
    return (
      <AccountPageShell title={t("account.confirm.title")}>
        <Typography>{t("account.confirm.created")}</Typography>
        <Button
          className="account-button"
          variant="contained"
          color="primary"
          component={RouterLink}
          to="/anmelden"
        >
          {t("account.login.title")}
        </Button>
      </AccountPageShell>
    );
  }

  if (!token || outcome === "invalid_link") {
    return (
      <AccountPageShell title={t("account.link_invalid.title")}>
        <Typography>{t("account.link_invalid.text")}</Typography>
        {/* Sending again needs the registration routes, which exist only while the switch is on. */}
        {isRegistrationActivated && (
          <>
            <Typography>{t("account.confirm.resend_text")}</Typography>
            <ResendRegistration
              submitLabel={t("account.link_invalid.request_new")}
              successText={t("account.confirm.resent")}
            />
          </>
        )}
      </AccountPageShell>
    );
  }

  return (
    <AccountPageShell title={t("account.confirm.title")}>
      <Typography>{t("account.confirm.text")}</Typography>
      <NewPasswordForm
        submitLabel={t("account.confirm.submit")}
        onSubmit={submit}
      />
    </AccountPageShell>
  );
};
