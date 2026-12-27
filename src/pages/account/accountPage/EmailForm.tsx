import { ReactElement } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { SubmitHandler, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { useAccountApi } from "@api/hooks/useAccountApi";
import { createEmailSchema } from "../shared/emailSchema";
import { FormTextField } from "../shared/FormTextField";
import { PasswordField } from "../shared/PasswordField";
import { RowFormCallbacks } from "./accountRows";
import { applyFailure } from "./applyFailure";
import { RowForm } from "./RowForm";

interface FormData {
  newEmail: string;
  emailPassword: string;
}

/**
 * Asks for a new sign-in address. It counts only once its link is confirmed, and the answer does not tell whether
 * the address belongs to someone.
 * @returns The form.
 */
export const EmailForm = ({
  onDone,
  ...callbacks
}: RowFormCallbacks): ReactElement => {
  const { t } = useTranslation();
  const { changeEmail } = useAccountApi();

  const {
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(
      z.object({
        newEmail: createEmailSchema(t),
        emailPassword: z.string().min(1, t("account.field_error.required")),
      })
    ),
    defaultValues: { newEmail: "", emailPassword: "" },
  });

  const onSubmit: SubmitHandler<FormData> = async (values) => {
    const result = await changeEmail(values.newEmail, values.emailPassword);

    if (result.status === "ok") {
      onDone(t("account.email_change.sent"));
      return;
    }

    applyFailure(
      result,
      setError,
      { email: "newEmail", password: "emailPassword" },
      "emailPassword",
      t
    );
  };

  return (
    <RowForm
      {...callbacks}
      intro={t("account.email_change.text")}
      submitLabel={t("account.email_change.submit")}
      isSubmitting={isSubmitting}
      error={errors.root?.message}
      onSubmit={handleSubmit(onSubmit)}
    >
      <FormTextField
        control={control}
        name="newEmail"
        type="email"
        label={t("account.field.new_email")}
        autoComplete="email"
      />
      <PasswordField
        control={control}
        name="emailPassword"
        label={t("account.field.your_current_password")}
        autoComplete="current-password"
      />
    </RowForm>
  );
};
