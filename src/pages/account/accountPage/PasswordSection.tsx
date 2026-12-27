import { ReactElement } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { SubmitHandler, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { useAccountApi } from "@api/hooks/useAccountApi";
import { PasswordField } from "../shared/PasswordField";
import { createNewPasswordSchema } from "../shared/passwordSchema";
import { RowFormCallbacks } from "./accountRows";
import { applyFailure } from "./applyFailure";
import { RowForm } from "./RowForm";

interface FormData {
  currentPassword: string;
  password: string;
}

export interface PasswordSectionProps extends RowFormCallbacks {
  /** User name, so a password manager knows which entry to update. */
  username: string;
}

/**
 * Changes the password. Other devices are signed out, this one stays signed in.
 * @param username User name of the account.
 * @returns The form.
 */
export const PasswordSection = ({
  username,
  onDone,
  ...callbacks
}: PasswordSectionProps): ReactElement => {
  const { t } = useTranslation();
  const { changePassword } = useAccountApi();

  const {
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(
      z.object({
        currentPassword: z.string().min(1, t("account.field_error.required")),
        ...createNewPasswordSchema(t).shape,
      })
    ),
    defaultValues: { currentPassword: "", password: "" },
  });

  const onSubmit: SubmitHandler<FormData> = async (values) => {
    const result = await changePassword(
      values.currentPassword,
      values.password
    );

    if (result.status === "ok") {
      onDone(t("account.password_change.done"));
      return;
    }

    applyFailure(
      result,
      setError,
      { current_password: "currentPassword", password: "password" },
      "currentPassword",
      t
    );
  };

  return (
    <RowForm
      {...callbacks}
      intro={t("account.password_change.text")}
      submitLabel={t("account.password_change.submit")}
      isSubmitting={isSubmitting}
      error={errors.root?.message}
      onSubmit={handleSubmit(onSubmit)}
    >
      <input
        type="text"
        className="visually-hidden"
        autoComplete="username"
        value={username}
        readOnly
        tabIndex={-1}
        aria-hidden="true"
      />
      <PasswordField
        control={control}
        name="currentPassword"
        label={t("account.field.current_password")}
        autoComplete="current-password"
      />
      <PasswordField
        control={control}
        name="password"
        label={t("account.field.new_password")}
        autoComplete="new-password"
        helperText={t("account.password_hint")}
      />
    </RowForm>
  );
};
