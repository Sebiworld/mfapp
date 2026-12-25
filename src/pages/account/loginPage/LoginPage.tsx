import { ReactElement } from "react";
import { Alert, Box, Button, Link, Typography } from "@mui/material";
import { zodResolver } from "@hookform/resolvers/zod";
import { SubmitHandler, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import {
  Link as RouterLink,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router";
import { z } from "zod";
import { LoginResult, useAuthApi } from "@api/hooks/useAuthApi";
import { useGlobalStore } from "@src/store/global.store";
import { selectIsLoggedIn } from "@src/store/auth/auth.selectors";
import { selectIsRegistrationActivated } from "@src/store/configuration/configuration.selectors";
import { toInternalPath } from "@utils/functions/toInternalPath";
import { AccountPageShell } from "../shared/AccountPageShell";
import { FormTextField } from "../shared/FormTextField";
import { PasswordField } from "../shared/PasswordField";

interface FormData {
  login: string;
  password: string;
}

/** Text per way a login can fail. */
const FAILURE_KEYS: Record<Exclude<LoginResult, "ok">, string> = {
  invalid_credentials: "account.login.wrong_credentials",
  throttled: "account.login.throttled",
  disabled: "auth.login-disabled",
  failed: "account.login.failed",
};

/**
 * Sign in with e-mail address or user name, then go back to the page the visitor came from.
 * @returns The page.
 */
export const LoginPage = (): ReactElement => {
  const { t } = useTranslation();
  const { login } = useAuthApi();
  const navigate = useNavigate();
  const location = useLocation();
  const returnPath = toInternalPath(
    (location.state as { from?: unknown } | null)?.from
  );
  const isLoggedIn = useGlobalStore(selectIsLoggedIn);
  const isRegistrationActivated = useGlobalStore(selectIsRegistrationActivated);

  const required = z.string().min(1, t("account.field_error.required"));
  const {
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(z.object({ login: required, password: required })),
    defaultValues: { login: "", password: "" },
  });

  const onSubmit: SubmitHandler<FormData> = async (values) => {
    const result = await login(
      values.login.trim(),
      values.password,
      returnPath
    );

    if (result === "ok") {
      navigate(returnPath, { replace: true });
      return;
    }

    setError("root", { message: t(FAILURE_KEYS[result]) });
  };

  if (isLoggedIn) {
    return <Navigate to={returnPath} replace />;
  }

  return (
    <AccountPageShell
      title={t("account.login.title")}
      photoCaption={t("account.login.photo")}
    >
      <Box
        component="form"
        className="account-form"
        noValidate
        onSubmit={handleSubmit(onSubmit)}
      >
        <FormTextField
          control={control}
          name="login"
          label={t("account.field.login")}
          autoComplete="username"
          slotProps={{
            htmlInput: {
              autoCapitalize: "none",
              autoCorrect: "off",
              spellCheck: false,
            },
          }}
        />
        <PasswordField
          control={control}
          name="password"
          label={t("account.field.password")}
          autoComplete="current-password"
          labelAction={
            <Link
              component={RouterLink}
              to="/passwort-vergessen"
              state={location.state}
            >
              {t("account.login.forgot")}
            </Link>
          }
        />

        {errors.root && <Alert severity="error">{errors.root.message}</Alert>}

        <Button
          className="account-button account-submit"
          type="submit"
          variant="contained"
          color="primary"
          loading={isSubmitting}
        >
          {t("account.login.submit")}
        </Button>
      </Box>

      {isRegistrationActivated && (
        <Typography className="account-under">
          <span>{t("account.login.no_account")}</span>{" "}
          <Link
            component={RouterLink}
            to="/registrieren"
            state={location.state}
          >
            {t("account.login.register")}
          </Link>
        </Typography>
      )}
    </AccountPageShell>
  );
};
