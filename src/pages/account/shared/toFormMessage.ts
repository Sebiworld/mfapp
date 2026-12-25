import { TFunction } from "i18next";
import { AccountResult } from "@api/hooks/useAccountApi";
import { useGlobalStore } from "@src/store/global.store";

/**
 * Text for a failure that concerns the whole form rather than one field.
 * @param result Result of the request.
 * @param t Translation.
 * @returns The text, or `null` when the form has nothing to show (success, or the session has ended).
 */
export const toFormMessage = (
  result: AccountResult,
  t: TFunction
): string | null => {
  switch (result.status) {
    case "ok":
    case "signed_out":
      return null;
    // A locked account is refused the deletion with the same code, without having access to the admin.
    case "managed_in_admin":
      return useGlobalStore.getState().user?.account_managed_in_admin
        ? t("account.overview.managed_in_admin")
        : t("account.failed");
    case "throttled":
      return t("account.too_many_requests");
    default:
      return t("account.failed");
  }
};
