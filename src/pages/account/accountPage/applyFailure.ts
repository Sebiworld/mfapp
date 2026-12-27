import { TFunction } from "i18next";
import { FieldPath, FieldValues, UseFormSetError } from "react-hook-form";
import { AccountResult } from "@api/hooks/useAccountApi";
import { fieldErrorKey } from "../shared/fieldErrorKey";
import { toFormMessage } from "../shared/toFormMessage";

/**
 * Shows a failed account request in its form: refused fields and a wrong password at the field, everything else
 * below the form.
 * @param result Result of the request.
 * @param setError Error setter of the form.
 * @param fields Form field per field name of the API.
 * @param passwordField Form field of the current password, where a wrong one is shown.
 * @param t Translation.
 */
export const applyFailure = <T extends FieldValues>(
  result: AccountResult,
  setError: UseFormSetError<T>,
  fields: Record<string, FieldPath<T>>,
  passwordField: FieldPath<T> | null,
  t: TFunction
): void => {
  if (result.status === "wrong_password" && passwordField) {
    setError(
      passwordField,
      { message: t("account.field_error.wrong_password") },
      { shouldFocus: true }
    );
    return;
  }

  if (result.status === "invalid") {
    let isShown = false;

    for (const [name, code] of Object.entries(result.fields)) {
      if (fields[name]) {
        setError(
          fields[name],
          { message: t(fieldErrorKey(code)) },
          { shouldFocus: !isShown }
        );
        isShown = true;
      }
    }

    if (isShown) {
      return;
    }
  }

  const message = toFormMessage(result, t);

  if (message) {
    setError("root", { message });
  }
};
