import { ReactElement } from "react";
import { Box, FormLabel } from "@mui/material";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { deDE } from "@mui/x-date-pickers/locales";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { Dayjs } from "dayjs";
import { useAccountApi } from "@api/hooks/useAccountApi";
import { UserDto } from "@models/user-dto.model";
import { accountFieldStyles } from "../shared/accountControls.styles";
import { RowFormCallbacks } from "./accountRows";
import { applyFailure } from "./applyFailure";
import {
  isPossibleBirthdate,
  MIN_BIRTHDATE,
  toBirthdateTimestamp,
  toPickerDate,
} from "./birthdate";
import { RowForm } from "./RowForm";

/** German names of the picker's buttons and placeholders. */
const PICKER_TEXTS =
  deDE.components.MuiLocalizationProvider.defaultProps.localeText;

const FIELD_ID = "account-birthdate";

interface FormData {
  birthdate: Dayjs | null;
}

export interface BirthdateFormProps extends RowFormCallbacks {
  user: UserDto;
}

/**
 * Birthday, which is optional. Only it is sent, so the name stays as it is.
 * @param user Signed-in account.
 * @returns The form.
 */
export const BirthdateForm = ({
  user,
  onDone,
  ...callbacks
}: BirthdateFormProps): ReactElement => {
  const { t } = useTranslation();
  const { updateProfile } = useAccountApi();

  const {
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(
      z.object({
        // A half typed date arrives as an invalid one, not as none.
        birthdate: z.custom<Dayjs | null>(
          (value) => isPossibleBirthdate(value as Dayjs | null),
          t("account.field_error.invalid_date")
        ),
      })
    ),
    defaultValues: { birthdate: toPickerDate(user.birthdate) },
  });

  const onSubmit: SubmitHandler<FormData> = async (values) => {
    const result = await updateProfile({
      birthdate: toBirthdateTimestamp(values.birthdate),
    });

    if (result.status === "ok") {
      onDone(t("account.profile.birthdate_saved"));
      return;
    }

    applyFailure(result, setError, { birthdate: "birthdate" }, null, t);
  };

  return (
    <RowForm
      {...callbacks}
      submitLabel={t("account.action.save")}
      isSubmitting={isSubmitting}
      error={errors.root?.message}
      onSubmit={handleSubmit(onSubmit)}
    >
      <Controller
        control={control}
        name="birthdate"
        render={({
          field: { ref, value, onChange, onBlur },
          fieldState: { error },
        }) => (
          <Box className="account-field" sx={accountFieldStyles}>
            <FormLabel htmlFor={FIELD_ID} error={!!error}>
              {t("account.field.birthdate")}
            </FormLabel>
            <DatePicker
              value={value}
              onChange={onChange}
              inputRef={ref}
              format="DD.MM.YYYY"
              localeText={PICKER_TEXTS}
              minDate={MIN_BIRTHDATE}
              disableFuture
              // A birthday is found faster from its year.
              openTo="year"
              views={["year", "month", "day"]}
              slotProps={{
                textField: {
                  id: FIELD_ID,
                  fullWidth: true,
                  onBlur,
                  helperText:
                    error?.message ?? t("account.profile.birthdate_hint"),
                  // Without a message the picker marks an impossible date itself.
                  ...(error && { error: true }),
                },
                field: { clearable: true },
                actionBar: { actions: ["clear", "cancel", "accept"] },
              }}
            />
          </Box>
        )}
      />
    </RowForm>
  );
};
