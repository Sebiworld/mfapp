import { ReactElement, useState } from "react";
import { Alert, Box, Button, Link, Typography } from "@mui/material";
import { zodResolver } from "@hookform/resolvers/zod";
import { SubmitHandler, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Link as RouterLink, useLocation } from "react-router";
import { z } from "zod";
import { MFApi } from "@api/axios/mfApi";
import { getApiError, isThrottled } from "@utils/functions/getApiError";
import { AccountPageShell } from "../shared/AccountPageShell";
import { FormTextField } from "../shared/FormTextField";

/**
 * Asks for a reset link. The answer is always the same and does not tell whether there is an account.
 * @returns The page.
 */
export const PasswordForgotPage = (): ReactElement => {
  const { t } = useTranslation();
  const location = useLocation();
  const [isSent, setIsSent] = useState(false);

  const {
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<{ login: string }>({
    resolver: zodResolver(
      z.object({
        login: z.string().trim().min(1, t("account.field_error.required")),
      })
    ),
    defaultValues: { login: "" },
  });

  const onSubmit: SubmitHandler<{ login: string }> = async ({ login }) => {
    try {
      await MFApi.requestPasswordReset({ login });
      setIsSent(true);
    } catch (error) {
      setError("root", {
        message: t(
          isThrottled(getApiError(error))
            ? "account.too_many_requests"
            : "account.failed"
        ),
      });
    }
  };

  const backLink = (
    <Link component={RouterLink} to="/anmelden" state={location.state}>
      {t("account.forgot.back")}
    </Link>
  );

  if (isSent) {
    return (
      <AccountPageShell title={t("account.forgot.done_title")}>
        <Typography>{t("account.forgot.done_text")}</Typography>
        <Typography variant="body2">{t("account.forgot.done_hint")}</Typography>
        <Box className="account-links">{backLink}</Box>
      </AccountPageShell>
    );
  }

  return (
    <AccountPageShell title={t("account.forgot.title")}>
      <Typography>{t("account.forgot.text")}</Typography>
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

        {errors.root && <Alert severity="error">{errors.root.message}</Alert>}

        <Button
          className="account-button"
          type="submit"
          variant="contained"
          color="primary"
          loading={isSubmitting}
        >
          {t("account.forgot.submit")}
        </Button>
      </Box>
      <Box className="account-links">{backLink}</Box>
    </AccountPageShell>
  );
};
