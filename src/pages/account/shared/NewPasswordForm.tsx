import { ReactElement, useMemo } from "react";
import { Alert, Box, Button } from "@mui/material";
import { zodResolver } from "@hookform/resolvers/zod";
import { SubmitHandler, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { PasswordField } from "./PasswordField";
import { createNewPasswordSchema } from "./passwordSchema";
import { fieldErrorKey } from "./fieldErrorKey";

/** Why a new password was not taken: a code for the field, or a text for the whole form. */
export interface NewPasswordFailure {
  field?: string;
  message?: string;
}

export interface NewPasswordFormProps {
  submitLabel: string;
  /** Sends the password; answers with a failure to show, or nothing when the page has moved on. */
  onSubmit: (password: string) => Promise<NewPasswordFailure | void>;
}

/**
 * One field for a new password with its minimum length.
 * @param submitLabel Text of the button.
 * @param onSubmit Sends the password.
 * @returns The form.
 */
export const NewPasswordForm = ({
  submitLabel,
  onSubmit,
}: NewPasswordFormProps): ReactElement => {
  const { t } = useTranslation();
  const schema = useMemo(() => createNewPasswordSchema(t), [t]);

  const {
    handleSubmit,
    control,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<{ password: string }>({
    resolver: zodResolver(schema),
    defaultValues: { password: "" },
  });

  const submit: SubmitHandler<{ password: string }> = async ({ password }) => {
    const failure = await onSubmit(password);

    if (failure?.field) {
      setError("password", { message: t(fieldErrorKey(failure.field)) });
      // The field is enabled again only with the next render.
      setTimeout(() => setFocus("password"), 0);
    } else if (failure?.message) {
      setError("root", { message: failure.message });
    }
  };

  return (
    <Box
      component="form"
      className="account-form"
      noValidate
      onSubmit={handleSubmit(submit)}
    >
      <PasswordField
        control={control}
        name="password"
        label={t("account.field.new_password")}
        autoComplete="new-password"
        helperText={t("account.password_hint")}
      />

      {errors.root && <Alert severity="error">{errors.root.message}</Alert>}

      <Button
        className="account-button"
        type="submit"
        variant="contained"
        color="primary"
        loading={isSubmitting}
      >
        {submitLabel}
      </Button>
    </Box>
  );
};
