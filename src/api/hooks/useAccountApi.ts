import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { MFApi } from "@api/axios/mfApi";
import { ProfileParams } from "@api/axios/accountApi";
import { authStoreActions } from "@src/store/auth/auth.actions";
import { hasStoredLogin } from "@src/store/auth/auth.selectors";
import { useGlobalStore } from "@src/store/global.store";
import { replaceRefreshToken } from "@api/session/tokenRenewal";
import { watchSession } from "@api/session/watchSession";
import {
  ApiError,
  getApiError,
  isThrottled,
} from "@utils/functions/getApiError";
import { logRequestError } from "@utils/functions/logRequestError";
import { useAuthApi } from "./useAuthApi";

/** Error codes with which the backend says that it does not know the login (any more). */
const SIGNED_OUT_CODES = [
  "user_not_logged_in",
  "access_token_invalid",
  "invalid_token",
  "invalid_user",
];
/** Error codes of an access token a renewal can replace. */
const RENEWABLE_CODES = ["access_token_expired", "access_token_invalid"];

/** What came of an account request. */
export type AccountResult =
  | { status: "ok" }
  /** The backend refused fields; `fields` holds a code per field. */
  | { status: "invalid"; fields: Record<string, string> }
  | { status: "wrong_password" }
  /** E-mail address and password of this account are changed in the admin only. */
  | { status: "managed_in_admin" }
  | { status: "throttled" }
  /** The session has ended; the tab is leaving it. */
  | { status: "signed_out" }
  | { status: "failed" };

interface UseAccountApiOutput {
  updateProfile: (params: ProfileParams) => Promise<AccountResult>;
  changeEmail: (email: string, password: string) => Promise<AccountResult>;
  changePassword: (
    currentPassword: string,
    password: string
  ) => Promise<AccountResult>;
  logoutAll: (landingPath?: string) => Promise<AccountResult>;
  deleteAccount: (
    password: string,
    landingPath?: string
  ) => Promise<AccountResult>;
}

/**
 * Requests of the signed-in account about itself. Each answers with what the form has to show.
 * @returns The requests.
 */
export const useAccountApi = (): UseAccountApiOutput => {
  const { t } = useTranslation();
  const { loadUser, renewAccess, signOutByRevocation, expireSession } =
    useAuthApi();

  /**
   * Turns a failed request into a result; ends the session the backend no longer knows.
   * @param error Value caught around the request.
   * @returns The result for the form.
   */
  const toFailure = useCallback(
    async (error: unknown): Promise<AccountResult> => {
      logRequestError("Error in account request:", error);
      const apiError: ApiError = getApiError(error);

      if (SIGNED_OUT_CODES.includes(apiError.errorcode ?? "")) {
        // A rejected renewal has ended the session already.
        if (hasStoredLogin(useGlobalStore.getState())) {
          await expireSession();
        }

        return { status: "signed_out" };
      }

      if (apiError.errorcode === "wrong_password") {
        return { status: "wrong_password" };
      }

      if (apiError.errorcode === "account_managed_in_admin") {
        // The page learns it from the account and replaces the forms.
        await loadUser();

        return { status: "managed_in_admin" };
      }

      if (Object.keys(apiError.fields).length) {
        return { status: "invalid", fields: apiError.fields };
      }

      return { status: isThrottled(apiError) ? "throttled" : "failed" };
    },
    [expireSession, loadUser]
  );

  /**
   * Runs a request that holds the renewal turn, where the automatic renewal does not apply: an outdated access
   * token is renewed after the turn has ended, and the request is sent once more.
   * @param run The request.
   * @throws The request's error, or the renewal's when the backend could not be reached.
   */
  const withFreshAccess = useCallback(
    async (run: () => Promise<void>): Promise<void> => {
      try {
        await run();
      } catch (error) {
        if (!RENEWABLE_CODES.includes(getApiError(error).errorcode ?? "")) {
          throw error;
        }

        const renewal = await renewAccess();

        if (typeof renewal !== "string") {
          // A rejected renewal has ended the session; without an answer the login stays.
          throw hasStoredLogin(useGlobalStore.getState()) ? renewal : error;
        }

        await run();
      }
    },
    [renewAccess]
  );

  const updateProfile = useCallback(
    async (params: ProfileParams): Promise<AccountResult> => {
      const isSameSession = watchSession();

      try {
        const user = (await MFApi.updateProfile(params)).data;

        if (!user?.id) {
          return { status: "failed" };
        }

        if (isSameSession()) {
          authStoreActions.setUser(user);
        }

        return { status: "ok" };
      } catch (error) {
        return toFailure(error);
      }
    },
    [toFailure]
  );

  const changeEmail = useCallback(
    async (email: string, password: string): Promise<AccountResult> => {
      try {
        await MFApi.changeEmail({ email, password });

        return { status: "ok" };
      } catch (error) {
        return toFailure(error);
      }
    },
    [toFailure]
  );

  const changePassword = useCallback(
    async (
      currentPassword: string,
      password: string
    ): Promise<AccountResult> => {
      let isChanged = false;

      try {
        await withFreshAccess(async () => {
          const renewal = await replaceRefreshToken(async () => {
            const response = await MFApi.changePassword({
              current_password: currentPassword,
              password,
            });
            isChanged = true;

            return response.data?.refresh_token;
          });

          if (renewal.status === "rejected") {
            await expireSession();
          }
        });

        return { status: "ok" };
      } catch (error) {
        // The password is changed already: whatever failed afterwards, saying it failed would be wrong.
        return isChanged ? { status: "ok" } : toFailure(error);
      }
    },
    [expireSession, toFailure, withFreshAccess]
  );

  const logoutAll = useCallback(
    async (landingPath: string = "/"): Promise<AccountResult> => {
      try {
        await withFreshAccess(() =>
          signOutByRevocation(
            () => MFApi.logoutAll(),
            landingPath,
            t("account.sessions.done")
          )
        );

        return { status: "ok" };
      } catch (error) {
        return toFailure(error);
      }
    },
    [signOutByRevocation, t, toFailure, withFreshAccess]
  );

  const deleteAccount = useCallback(
    async (
      password: string,
      landingPath: string = "/"
    ): Promise<AccountResult> => {
      try {
        await withFreshAccess(() =>
          signOutByRevocation(
            () => MFApi.deleteAccount({ password }),
            landingPath,
            t("account.delete.done")
          )
        );

        return { status: "ok" };
      } catch (error) {
        return toFailure(error);
      }
    },
    [signOutByRevocation, t, toFailure, withFreshAccess]
  );

  return {
    updateProfile,
    changeEmail,
    changePassword,
    logoutAll,
    deleteAccount,
  };
};
