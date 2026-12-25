import { ReactElement } from "react";
import { Box } from "@mui/material";
import { zodResolver } from "@hookform/resolvers/zod";
import { SubmitHandler, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { useAccountApi } from "@api/hooks/useAccountApi";
import { UserDto } from "@models/user-dto.model";
import { FormTextField } from "../shared/FormTextField";
import { RowFormCallbacks } from "./accountRows";
import { applyFailure } from "./applyFailure";
import { RowForm } from "./RowForm";

interface FormData {
  firstName: string;
  lastName: string;
}

export interface NameFormProps extends RowFormCallbacks {
  user: UserDto;
}

/**
 * First and last name. Only these two are sent, so the rest of the profile stays as it is.
 * @param user Signed-in account.
 * @returns The form.
 */
export const NameForm = ({
  user,
  onDone,
  ...callbacks
}: NameFormProps): ReactElement => {
  const { t } = useTranslation();
  const { updateProfile } = useAccountApi();

  const required = z.string().trim().min(1, t("account.field_error.required"));
  const {
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(
      z.object({ firstName: required, lastName: required })
    ),
    defaultValues: {
      firstName: user.first_name ?? "",
      lastName: user.last_name ?? "",
    },
  });

  const onSubmit: SubmitHandler<FormData> = async (values) => {
    const result = await updateProfile({
      first_name: values.firstName.trim(),
      last_name: values.lastName.trim(),
    });

    if (result.status === "ok") {
      onDone(t("account.profile.name_saved"));
      return;
    }

    applyFailure(
      result,
      setError,
      { first_name: "firstName", last_name: "lastName" },
      null,
      t
    );
  };

  return (
    <RowForm
      {...callbacks}
      submitLabel={t("account.action.save")}
      isSubmitting={isSubmitting}
      error={errors.root?.message}
      onSubmit={handleSubmit(onSubmit)}
    >
      <Box className="account-two">
        <FormTextField
          control={control}
          name="firstName"
          label={t("account.field.first_name")}
          autoComplete="given-name"
        />
        <FormTextField
          control={control}
          name="lastName"
          label={t("account.field.last_name")}
          autoComplete="family-name"
        />
      </Box>
    </RowForm>
  );
};
