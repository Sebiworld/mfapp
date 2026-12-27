import { ReactElement, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControl,
  FormControlLabel,
  FormHelperText,
  Link,
  Typography,
} from "@mui/material";
import { zodResolver } from "@hookform/resolvers/zod";
import { AxiosError } from "axios";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { Trans, useTranslation } from "react-i18next";
import { Link as RouterLink, useLocation } from "react-router";
import { z } from "zod";
import { MFApi } from "@api/axios/mfApi";
import { ErrorCard } from "@components/errorCard/ErrorCard";
import { LogoLoader } from "@components/logoLoader/LogoLoader";
import { ErrorResponseDto } from "@models/error-response-dto.model";
import { useGlobalStore } from "@src/store/global.store";
import { selectIsRegistrationActivated } from "@src/store/configuration/configuration.selectors";
import { selectIsPartInitialized } from "@src/store/initialization/initialization.selectors";
import { getApiError, isThrottled } from "@utils/functions/getApiError";
import { AccountPageShell } from "../shared/AccountPageShell";
import { createEmailSchema } from "../shared/emailSchema";
import { fieldErrorKey } from "../shared/fieldErrorKey";
import { FormTextField } from "../shared/FormTextField";
import { ResendRegistration } from "../shared/ResendRegistration";

interface FormData {
  first_name: string;
  last_name: string;
  email: string;
  privacy_accepted: boolean;
}

/** Fields of the form in their order, to focus the first rejected one. */
const FIELDS = [
  "first_name",
  "last_name",
  "email",
  "privacy_accepted",
] as const;

/** A switched-off registration looks like any unknown address. */
const NOT_FOUND = new AxiosError(
  "Not found",
  "not_found_exception"
) as AxiosError<ErrorResponseDto>; // the card only reads the code

/**
 * The registration form, followed by the hint to look for the mail. The same hint appears for an address that has
 * an account already.
 * @returns The form or the hint.
 */
const RegistrationForm = (): ReactElement => {
  const { t } = useTranslation();
  const location = useLocation();
  const [sentTo, setSentTo] = useState<string | null>(null);

  const required = z.string().trim().min(1, t("account.field_error.required"));
  const {
    handleSubmit,
    control,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(
      z.object({
        first_name: required,
        last_name: required,
        email: createEmailSchema(t),
        privacy_accepted: z
          .boolean()
          .refine(Boolean, t("account.field_error.privacy_not_accepted")),
      })
    ),
    defaultValues: {
      first_name: "",
      last_name: "",
      email: "",
      privacy_accepted: false,
    },
  });
  const [honeypot, setHoneypot] = useState("");

  const onSubmit: SubmitHandler<FormData> = async (values) => {
    try {
      await MFApi.register({ ...values, website: honeypot });
      setSentTo(values.email);
    } catch (error) {
      const apiError = getApiError(error);
      const rejected = FIELDS.filter((field) => apiError.fields[field]);

      for (const field of rejected) {
        setError(field, {
          message: t(fieldErrorKey(apiError.fields[field])),
        });
      }

      if (rejected.length) {
        // The fields are enabled again only with the next render.
        setTimeout(() => setFocus(rejected[0]), 0);
        return;
      }

      setError("root", {
        message: t(
          isThrottled(apiError) ? "account.too_many_requests" : "account.failed"
        ),
      });
    }
  };

  if (sentTo !== null) {
    return (
      <AccountPageShell title={t("account.registration.done_title")}>
        <Typography className="account-text">
          {t("account.registration.done_text", { email: sentTo })}
        </Typography>
        <ResendRegistration
          email={sentTo}
          submitLabel={t("account.registration.resend")}
          successText={t("account.registration.resent")}
        />
      </AccountPageShell>
    );
  }

  return (
    <AccountPageShell
      title={t("account.registration.title")}
      photoCaption={t("account.registration.photo")}
    >
      <Box
        component="form"
        className="account-form"
        noValidate
        onSubmit={handleSubmit(onSubmit)}
      >
        <FormTextField
          control={control}
          name="first_name"
          label={t("account.field.first_name")}
          autoComplete="given-name"
        />
        <FormTextField
          control={control}
          name="last_name"
          label={t("account.field.last_name")}
          autoComplete="family-name"
        />
        <FormTextField
          control={control}
          name="email"
          type="email"
          label={t("account.field.email")}
          autoComplete="email"
        />

        <FormControl error={!!errors.privacy_accepted} required>
          <Controller
            control={control}
            name="privacy_accepted"
            render={({ field: { value, onChange, onBlur, ref } }) => (
              <FormControlLabel
                control={
                  <Checkbox
                    checked={value}
                    onChange={onChange}
                    onBlur={onBlur}
                    slotProps={{ input: { ref } }}
                  />
                }
                label={
                  <span>
                    <Trans
                      i18nKey="account.registration.privacy"
                      components={{
                        // A new tab keeps what has been typed.
                        policy: (
                          <Link
                            href="/datenschutz/"
                            target="_blank"
                            rel="noopener"
                          />
                        ),
                      }}
                    />
                  </span>
                }
              />
            )}
          />
          {errors.privacy_accepted && (
            <FormHelperText>{errors.privacy_accepted.message}</FormHelperText>
          )}
        </FormControl>

        <Box className="hp-website" aria-hidden="true">
          <input
            type="text"
            name="website"
            value={honeypot}
            onChange={(event) => setHoneypot(event.target.value)}
            tabIndex={-1}
            autoComplete="off"
          />
        </Box>

        {errors.root && <Alert severity="error">{errors.root.message}</Alert>}

        <Button
          className="account-button account-submit"
          type="submit"
          variant="contained"
          color="primary"
          loading={isSubmitting}
        >
          {t("account.registration.submit")}
        </Button>
      </Box>

      <Typography className="account-under">
        {t("account.registration.has_account")}{" "}
        <Link component={RouterLink} to="/anmelden" state={location.state}>
          {t("account.registration.login")}
        </Link>
      </Typography>
    </AccountPageShell>
  );
};

/**
 * Registration page; exists only while the registration is switched on.
 * @returns The form, the not-found card, or the loader until the configuration is known.
 */
export const RegistrationPage = (): ReactElement => {
  const isConfigurationLoaded = useGlobalStore(
    selectIsPartInitialized("configuration")
  );
  const isRegistrationActivated = useGlobalStore(selectIsRegistrationActivated);

  if (!isConfigurationLoaded) {
    return <LogoLoader />;
  }

  return isRegistrationActivated ? (
    <RegistrationForm />
  ) : (
    <ErrorCard errorResponse={NOT_FOUND} />
  );
};
