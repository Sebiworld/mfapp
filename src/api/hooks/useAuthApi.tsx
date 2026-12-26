import { MFApi } from "@api/axios/mfApi";
import { AuthAccessResponse } from "@api/axios/authApi";
import { UserDto } from "@models/user-dto.model";
import { authStoreActions } from "@src/store/auth/auth.actions";
import {
  hasStoredLogin,
  selectCurrentUser,
  selectRefreshToken,
  selectUserHash,
} from "@src/store/auth/auth.selectors";
import { selectConfigurationParams } from "@src/store/configuration/configuration.selectors";
import { useGlobalStore } from "@src/store/global.store";
import { initializationStoreActions } from "@src/store/initialization/initialization.actions";
import { useCallback, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import axios from "axios";
import { getApiError, isThrottled } from "@utils/functions/getApiError";
import { logRequestError } from "@utils/functions/logRequestError";
import { useReset } from "./useReset";
import { sleep } from "@utils/functions/sleep";
import { SessionChangedError, watchSession } from "@api/session/watchSession";
import {
  clearSessionTraces,
  discardSessionData,
  endAccountSession,
} from "@api/session/accountSession";
import {
  isTabSessionStorageUsable,
  startNewTabSession,
} from "@src/store/tabSession/tabSession";
import { rememberSplashGreeting } from "@core/splashScreen/bootSplash";
import { PendingToast } from "@utils/functions/reloadApp";
import {
  isUnreachableError,
  endSessionByRevocation,
  renewSharedAccess,
} from "@api/session/tokenRenewal";

/**
 * Tells whether the backend answered with another account than the logged-in one in the store (e.g. a store
 * changed by hand, or another tab that logged in meanwhile). A stored guest or no stored user is no change.
 * @param storedUser User in the store before the request.
 * @param loadedUser User the backend answered with.
 * @returns `true` when the stored logged-in account and the answered account differ.
 */
const isOtherAccount = (
  storedUser: UserDto | undefined,
  loadedUser: UserDto
): boolean => !!storedUser?.isLoggedIn && storedUser.id !== loadedUser.id;

/**
 * Ends the account session in every tab (see `endAccountSession`). A browser that blocks the storage keeps this tab
 * instead of reloading it, which would lose the tokens: notices and console of the ended session are cleared, the app
 * data are loaded again in memory and the notice is shown at once.
 * @param includeAuth `false` keeps tokens and user (they belong to the new account).
 * @param reinitialize Loads the app data again.
 * @param notice Notice for the user.
 */
const endSession = async (
  includeAuth: boolean,
  reinitialize: () => Promise<void>,
  notice?: PendingToast
): Promise<void> => {
  if (endAccountSession(includeAuth, notice)) {
    return;
  }

  clearSessionTraces();
  await reinitialize();

  if (notice) {
    toast[notice.type](notice.message);
  }
};

/** Result of a login; `failed` covers everything that is neither wrong credentials nor throttling. */
export type LoginResult =
  "ok" | "invalid_credentials" | "throttled" | "disabled" | "failed";

/** Result of confirming a registration. */
export type ConfirmRegistrationResult =
  /** Account created and signed in. */
  | { status: "ok" }
  /** Unknown, used or expired link. */
  | { status: "invalid_link" }
  /** The backend refused the password; the link stays usable. */
  | { status: "invalid_password"; code: string }
  | { status: "throttled" }
  /** Account created, but signing in did not work. */
  | { status: "created" }
  | { status: "failed" };

interface UseAuthApiOutput {
  loadUser: () => Promise<UserDto | true | Error>;
  renewAccess: () => Promise<string | Error>;
  login: (
    login: string,
    password: string,
    returnPath?: string
  ) => Promise<LoginResult>;
  logout: () => Promise<boolean>;
  confirmRegistration: (
    token: string,
    password: string,
    landingPath: string
  ) => Promise<ConfirmRegistrationResult>;
  signOutByRevocation: (
    revoke: () => Promise<unknown>,
    landingPath: string,
    message: string
  ) => Promise<void>;
  expireSession: () => Promise<void>;
  initialize: () => Promise<void>;
}

export const useAuthApi = (): UseAuthApiOutput => {
  const { t } = useTranslation();

  const config = useGlobalStore(selectConfigurationParams);

  const { reset, reinitialize } = useReset();
  // `loadUser` stays the same function for the whole visit and reads the current one from here.
  const reinitializeRef = useRef(reinitialize);

  useEffect(() => {
    reinitializeRef.current = reinitialize;
  }, [reinitialize]);

  // Reads the hash at call time and stays the same function for the whole visit: the app initialization depends
  // on it and must not start again when the user or the token changes.
  const loadUser = useCallback(async (): Promise<UserDto | true | Error> => {
    try {
      const params: { [key: string]: unknown } = {};
      const storedUser = selectCurrentUser(useGlobalStore.getState());
      const hash = selectUserHash(useGlobalStore.getState());
      if (hash) {
        params.hash = hash;
      }

      const isSameSession = watchSession();
      const response = await MFApi.getCurrentUser(params);

      // The answer belongs to a session that has ended meanwhile (e.g. a logout): it must not bring its user back.
      if (!isSameSession()) {
        return new SessionChangedError();
      }

      if (response.status === 204) {
        return true;
      }

      if (!response.data?.id) {
        throw new Error("No valid user object found");
      }

      authStoreActions.setUser(response.data);

      // Data and views of the previous account must not stay in any tab: end its session everywhere and keep only
      // the new tokens and user. The reloaded tab asks with the new user's hash, so this cannot repeat.
      if (isOtherAccount(storedUser, response.data)) {
        await endSession(false, reinitializeRef.current);
      }

      return response.data;
    } catch (error) {
      logRequestError("Error in data fetch:", error);
      return error as Error;
    }
  }, []);

  /**
   * Renews the access token of the stored login, together with the other tabs of the browser (see
   * `renewSharedAccess`). A refresh token the backend rejects ends the session in every tab; a renewal without an
   * answer keeps the login, so the next request tries again.
   * @returns The new access token, or the reason there is none: the request error when the backend could not be
   * reached (see `isUnreachableError`), otherwise an error for an ended session.
   */
  const renewAccess = useCallback(async (): Promise<string | Error> => {
    // Read at call time: another tab may have renewed the tokens since this hook rendered.
    const refreshToken = selectRefreshToken(useGlobalStore.getState());

    if (!refreshToken) {
      await reset();
      return new Error("No refresh token found");
    }

    const renewal = await renewSharedAccess(refreshToken);

    switch (renewal.status) {
      case "renewed":
        // Tokens taken over from another tab belong to the same user, who is loaded already.
        if (renewal.requested) {
          await sleep(10);
          await loadUser();
        }

        return renewal.accessToken;
      case "unreachable":
        logRequestError("Could not renew the access:", renewal.error);
        return renewal.error instanceof Error
          ? renewal.error
          : new Error("Could not renew the access");
      case "discarded":
        return new SessionChangedError();
      case "rejected":
        // Every tab holds the same, now rejected, refresh token: all of them end the session. This tab says why.
        await endSession(true, reinitializeRef.current, {
          type: "warning",
          message: t("auth.session-ended"),
        });
        return new Error("The refresh token was rejected");
      case "invalid":
        await reset();
        return new Error("No valid access token retrieved");
    }
  }, [loadUser, reset, t]);

  /**
   * Signs in with a refresh token the backend has just issued: fetches the access token and the user, then starts
   * the new session in every tab. The address becomes `landingPath` first, so the reloaded tab opens there.
   * @param refreshToken Token of a login or of a confirmed registration.
   * @param landingPath Path the tab shows signed in.
   * @param greet Whether the reloaded tab greets the user.
   * @throws When no access token or user could be loaded; address and tokens are restored by the caller's reset.
   */
  const signIn = useCallback(
    async (
      refreshToken: string,
      landingPath: string,
      greet: boolean
    ): Promise<void> => {
      // Not shared with the other tabs: the login starts a new session for all of them below.
      let access: AuthAccessResponse | undefined;

      try {
        access = (await MFApi.loginAccess(refreshToken)).data;
      } catch (error) {
        logRequestError("Error while trying to get access:", error);
      }

      if (!access?.access_token || !access.refresh_token) {
        throw new Error("No valid access token retrieved after login.");
      }

      const previousAddress = window.location.href;
      window.history.replaceState(window.history.state, "", landingPath);

      try {
        // A stored login of another account ends before the new tokens are stored: neither tokens another tab
        // renews for it nor a renewal still running in this tab may replace them.
        if (hasStoredLogin(useGlobalStore.getState())) {
          startNewTabSession();
          discardSessionData(true);
        }

        authStoreActions.setAccessToken(
          access.access_token,
          access.refresh_token
        );
        await sleep(10);
        await loadUser();

        // `loadUser` above has stored the user.
        const loadedUser = selectCurrentUser(useGlobalStore.getState());
        if (!loadedUser?.id) {
          throw new Error("No valid user object found after login.");
        }

        const name = loadedUser.first_name || loadedUser.name;

        // Only a tab that reloads has a splash to greet on (see `endAccountSession`).
        if (name && isTabSessionStorageUsable()) {
          rememberSplashGreeting(name);
        }

        // Every tab, this one included, starts again as the new account: no view or request of the guest visit
        // stays. Only the new tokens and user are kept; the greeting is shown by the reloaded tab.
        await endSession(
          false,
          reinitialize,
          greet
            ? {
                type: "success",
                message: t("auth.login-successful", { name }),
              }
            : undefined
        );
      } catch (error) {
        window.history.replaceState(window.history.state, "", previousAddress);
        throw error;
      }
    },
    [loadUser, reinitialize, t]
  );

  const login = useCallback(
    async (
      loginName: string,
      password: string,
      returnPath: string = "/"
    ): Promise<LoginResult> => {
      if (config?.disable_login) {
        return "disabled";
      }

      let refreshToken: string | undefined;

      try {
        refreshToken = (await MFApi.login(loginName, password)).data
          ?.refresh_token;
      } catch (error) {
        logRequestError("Error while trying to login:", error);

        const apiError = getApiError(error);

        if (isThrottled(apiError)) {
          return "throttled";
        }

        // Nothing is stored yet, so there is nothing to reset and the form keeps its input.
        return apiError.status === 401 ? "invalid_credentials" : "failed";
      }

      if (!refreshToken) {
        return "failed";
      }

      try {
        await signIn(refreshToken, returnPath, true);

        return "ok";
      } catch (error) {
        logRequestError("Error while trying to login:", error);
        await reset();

        return "failed";
      }
    },
    [config?.disable_login, reset, signIn]
  );

  const confirmRegistration = useCallback(
    async (
      token: string,
      password: string,
      landingPath: string
    ): Promise<ConfirmRegistrationResult> => {
      let refreshToken: string | undefined;

      try {
        refreshToken = (await MFApi.confirmRegistration({ token, password }))
          .data?.refresh_token;
      } catch (error) {
        logRequestError("Error while trying to confirm registration:", error);

        const apiError = getApiError(error);

        // A switched-off registration answers an unusable link like an unknown route.
        if (apiError.errorcode === "token_invalid" || apiError.status === 404) {
          return { status: "invalid_link" };
        }

        if (apiError.fields.password) {
          return { status: "invalid_password", code: apiError.fields.password };
        }

        return { status: isThrottled(apiError) ? "throttled" : "failed" };
      }

      if (!refreshToken) {
        return { status: "failed" };
      }

      try {
        await signIn(refreshToken, landingPath, false);

        return { status: "ok" };
      } catch (error) {
        logRequestError("Error while signing in the new account:", error);
        await reset();

        return { status: "created" };
      }
    },
    [reset, signIn]
  );

  /**
   * Sends a request that revokes every token of the account and ends the session in every tab.
   * @param revoke Sends the request; when it fails, the error reaches the caller and the login stays.
   * @param landingPath Path the reloaded tab shows.
   * @param message Notice for the user.
   */
  const signOutByRevocation = useCallback(
    async (
      revoke: () => Promise<unknown>,
      landingPath: string,
      message: string
    ): Promise<void> => {
      const notice: PendingToast = { type: "success", message };
      let isReloading = false;

      await endSessionByRevocation(revoke, () => {
        window.history.replaceState(window.history.state, "", landingPath);
        isReloading = endAccountSession(true, notice);
      });

      // Only a browser that blocks the storage gets here without a reload; loading again must not hold the turn.
      if (!isReloading) {
        clearSessionTraces();
        await reinitialize();
        toast.success(message);
      }
    },
    [reinitialize]
  );

  /** Ends a session the backend no longer knows, in every tab, and says so. */
  const expireSession = useCallback(async (): Promise<void> => {
    await endSession(true, reinitialize, {
      type: "warning",
      message: t("auth.session-ended"),
    });
  }, [reinitialize, t]);

  const logout = useCallback(async () => {
    let notice: PendingToast;

    try {
      await MFApi.logout();

      notice = { type: "success", message: t("auth.logout-successful") };
    } catch (error) {
      logRequestError("Error while trying to logout:", error);

      if (axios.isAxiosError(error)) {
        notice = {
          type: "error",
          message: t("auth.logout-error", {
            message: error.message,
            code: error.code,
          }),
        };
      } else {
        notice = {
          type: "error",
          message: t("auth.logout-error", {
            message: (error as { message?: string })?.message || "Unknown",
            code: "unknown",
          }),
        };
      }
    }

    // Tokens, user and the data loaded with them go at once in every tab, and every tab reloads, so nothing of the
    // account stays visible or in memory. The notice is shown by the reloaded tab.
    await endSession(true, reinitialize, notice);

    return true;
  }, [reinitialize, t]);

  // A stored login that cannot be checked because the backend is out of reach stays hidden, and stays stored, until
  // a later check gets an answer (see `AuthGate`); a guest starts as before.
  const initialize = useCallback(async () => {
    const result = await loadUser();

    initializationStoreActions.setStoredLoginUnreachable(
      isUnreachableError(result) && hasStoredLogin(useGlobalStore.getState())
    );
    initializationStoreActions.setPartInitialized("auth");
  }, [loadUser]);

  return {
    loadUser,
    renewAccess,
    login,
    logout,
    confirmRegistration,
    signOutByRevocation,
    expireSession,
    initialize,
  };
};
