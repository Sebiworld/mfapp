import { ReactElement, useState } from "react";
import { Alert, Box, Button } from "@mui/material";
import { zodResolver } from "@hookform/resolvers/zod";
import { SubmitHandler, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { MFApi } from "@api/axios/mfApi";
import { getApiError, isThrottled } from "@utils/functions/getApiError";
import { FormTextField } from "./FormTextField";
import { createEmailSchema } from "./emailSchema";

export interface ResendRegistrationProps {
  /** Address to send to; without it the visitor enters one. */
  email?: string;
  submitLabel: string;
  successText: string;
}

/**
 * Asks for the confirmation mail of an open registration again. The answer does not tell whether there is one.
 * @param email Address to send to.
 * @param submitLabel Text of the button.
 * @param successText Text after sending.
 * @returns The button, with an address field when none is given.
 */
export const ResendRegistration = ({
  email,
  submitLabel,
  successText,
}: ResendRegistrationProps): ReactElement => {
  const { t } = useTranslation();
  const [isSent, setIsSent] = useState(false);

  const {
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string }>({
    resolver: zodResolver(z.object({ email: createEmailSchema(t) })),
    defaultValues: { email: email ?? "" },
  });

  const send: SubmitHandler<{ email: string }> = async (values) => {
    setIsSent(false);

    try {
      await MFApi.resendRegistration({ email: values.email });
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

  return (
    <Box
      component="form"
      className="account-form"
      noValidate
      onSubmit={handleSubmit(send)}
    >
      {email === undefined && (
        <FormTextField
          control={control}
          name="email"
          type="email"
          label={t("account.field.email")}
          autoComplete="email"
        />
      )}

      {errors.root && <Alert severity="error">{errors.root.message}</Alert>}

      {isSent && (
        <Alert severity="success" role="status">
          {successText}
        </Alert>
      )}

      <Button
        className="account-button"
        type="submit"
        variant={email === undefined ? "contained" : "outlined"}
        color="primary"
        loading={isSubmitting}
      >
        {submitLabel}
      </Button>
    </Box>
  );
};
