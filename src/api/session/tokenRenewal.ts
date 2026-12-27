import axios, { AxiosError } from "axios";
import { MFApi } from "@api/axios/mfApi";
import { authStoreActions } from "@src/store/auth/auth.actions";
import {
  selectAccessToken,
  selectRefreshToken,
} from "@src/store/auth/auth.selectors";
import { useGlobalStore } from "@src/store/global.store";
import {
  getOwnTabSession,
  isTabSessionCurrent,
} from "@src/store/tabSession/tabSession";
import {
  readSharedTokens,
  SharedTokens,
  shouldTakeOverSharedToken,
  writeSharedTokens,
} from "@src/store/tabSession/sharedTokens";
import { RenewalLockTimeoutError, runRenewalExclusively } from "./renewalLock";
import { watchSession } from "./watchSession";

/**
 * Tells whether a request failed because the backend could not be reached (no answer, e.g. offline, or a gateway
 * error in front of it), as opposed to an answer that rejects the request. A token renewal that waited in vain for
 * another tab's renewal counts as unreachable too.
 * @param result Result of a request helper.
 * @returns `true` for a missing answer, a 5xx status or a renewal that did not get its turn.
 */
export const isUnreachableError = (result: unknown): boolean =>
  result instanceof RenewalLockTimeoutError ||
  (axios.isAxiosError(result) &&
    !axios.isCancel(result) &&
    (!result.response || result.response.status >= 500));

/** Statuses with which the backend rejects a refresh token for good (expired, rotated, deleted by a logout). */
const REJECTING_STATUSES = [400, 401];

/**
 * Result of a token renewal:
 * - `renewed`: the tokens are in the store; `requested` tells whether this tab asked the backend or took over the
 *   tokens another tab had renewed.
 * - `rejected`: the backend no longer accepts the refresh token; the session is over.
 * - `invalid`: the backend answered without tokens.
 * - `unreachable`: no answer (offline, 5xx) or another tab's renewal did not end; the tokens stay for a later try.
 * - `discarded`: the session ended (e.g. a logout) while the renewal ran; its result was dropped.
 */
export type TokenRenewal =
  | { status: "renewed"; accessToken: string; requested: boolean }
  | { status: "rejected" }
  | { status: "invalid" }
  | { status: "unreachable"; error: unknown }
  | { status: "discarded" };

/**
 * Tells whether the backend rejected the refresh token, as opposed to a request that got no answer.
 * @param error Error of the renewal request.
 * @returns `true` for an answer with a rejecting status.
 */
const isRejection = (error: unknown): boolean =>
  axios.isAxiosError(error) &&
  !!error.response &&
  REJECTING_STATUSES.includes(error.response.status);

/**
 * Tells whether a request was given up because its answer took too long.
 * @param error Error of the request.
 * @returns `true` for a timeout.
 */
const isTimeout = (error: unknown): boolean =>
  axios.isAxiosError(error) &&
  (error.code === AxiosError.ECONNABORTED ||
    error.code === AxiosError.ETIMEDOUT);

/**
 * Puts tokens another tab has renewed into this tab's store.
 * @param tokens The renewed tokens.
 * @returns The result for the caller.
 */
const takeOver = (tokens: SharedTokens): TokenRenewal => {
  authStoreActions.setAccessToken(tokens.accessToken, tokens.refreshToken);

  return {
    status: "renewed",
    accessToken: tokens.accessToken,
    requested: false,
  };
};

/** What a task knows while it is this tab's turn to use the tokens. */
interface RenewalTurn {
  /** Account session of the tab when the task was asked for. */
  session: string | null;
  /** Tells whether that session still runs: no logout or account change meanwhile. */
  isCurrent: () => boolean;
}

/**
 * Runs a task while no tab of the browser renews the tokens (see `runRenewalExclusively`).
 * @param task Task to run.
 * @returns The task's result.
 * @throws RenewalLockTimeoutError when another tab's turn did not end in time.
 */
const runInRenewalTurn = <T>(
  task: (turn: RenewalTurn) => Promise<T>
): Promise<T> => {
  const isSameSession = watchSession();
  const session = getOwnTabSession();
  const isCurrent = (): boolean =>
    isSameSession() && getOwnTabSession() === session && isTabSessionCurrent();

  return runRenewalExclusively(() => task({ session, isCurrent }));
};

/**
 * Stores a new token pair for all tabs.
 * @param session Account session the tokens belong to.
 * @param accessToken Access token.
 * @param refreshToken Refresh token.
 */
const storeTokens = (
  session: string | null,
  accessToken: string,
  refreshToken: string
): void => {
  // Shared first, so a tab that writes the store in between already finds the newer tokens.
  if (session !== null) {
    writeSharedTokens({ session, accessToken, refreshToken });
  }

  authStoreActions.setAccessToken(accessToken, refreshToken);
};

/**
 * Sends a refresh token and stores the pair the backend answers with. Only call it in a renewal turn.
 * @param refreshToken Refresh token to send.
 * @param turn The turn the tab holds.
 * @returns What came of the renewal.
 */
const requestRenewal = async (
  refreshToken: string,
  { session, isCurrent }: RenewalTurn
): Promise<TokenRenewal> => {
  let tokens: { accessToken?: string; refreshToken?: string } = {};
  let tokenToSend = refreshToken;
  let hasRetriedTimeout = false;
  let hasTriedSharedToken = false;

  for (;;) {
    try {
      const response = await MFApi.loginAccess(tokenToSend);
      tokens = {
        accessToken: response.data?.access_token,
        refreshToken: response.data?.refresh_token,
      };
      break;
    } catch (error) {
      if (!isCurrent()) {
        return { status: "discarded" };
      }

      // The server may have renewed before the answer was given up: a second request right away still falls
      // into the backend's grace period for the replaced token. Once only, so a hanging server ends here.
      if (isTimeout(error) && !hasRetriedTimeout) {
        hasRetriedTimeout = true;
        continue;
      }

      if (!isRejection(error)) {
        return { status: "unreachable", error };
      }

      // The own token is invalid now, so any other token of this session is worth one try: another tab may
      // have renewed first (a lease taken at the same moment, a tab of older code), and a newer token may
      // carry an earlier expiry (shorter token lifetime, server clock set back).
      const shared = readSharedTokens(session);

      if (
        !hasTriedSharedToken &&
        shared &&
        shared.refreshToken !== tokenToSend
      ) {
        hasTriedSharedToken = true;
        takeOver(shared);
        tokenToSend = shared.refreshToken;
        continue;
      }

      return { status: "rejected" };
    }
  }

  if (!isCurrent()) {
    return { status: "discarded" };
  }

  if (!tokens.accessToken || !tokens.refreshToken) {
    return { status: "invalid" };
  }

  storeTokens(session, tokens.accessToken, tokens.refreshToken);

  return {
    status: "renewed",
    accessToken: tokens.accessToken,
    requested: true,
  };
};

/**
 * Renews the access token for all tabs of the browser. The refresh token changes with every renewal, so only one
 * tab may use it at a time: the tabs take turns, and a tab whose turn comes after another tab's renewal takes that
 * tab's tokens over instead of sending the outdated refresh token. Only an answer that rejects the refresh token
 * ends the session; a renewal without an answer keeps it. A renewal whose session ended while it ran (logout, other
 * account) leaves the store alone, also in a browser that blocks the storage.
 * @param refreshToken Refresh token this tab holds.
 * @returns What came of the renewal.
 */
export const renewSharedAccess = async (
  refreshToken: string
): Promise<TokenRenewal> => {
  try {
    return await runInRenewalTurn(async (turn): Promise<TokenRenewal> => {
      if (!turn.isCurrent()) {
        return { status: "discarded" };
      }

      const renewedMeanwhile = readSharedTokens(turn.session);

      if (
        renewedMeanwhile &&
        shouldTakeOverSharedToken(renewedMeanwhile.refreshToken, refreshToken)
      ) {
        return takeOver(renewedMeanwhile);
      }

      return requestRenewal(refreshToken, turn);
    });
  } catch (error) {
    return { status: "unreachable", error };
  }
};

/**
 * Takes over the tokens another tab has renewed, so a request sent in this turn carries the current access token.
 * @param session Account session of the tab.
 */
const takeOverNewerTokens = (session: string | null): void => {
  const shared = readSharedTokens(session);

  if (
    shared &&
    shouldTakeOverSharedToken(
      shared.refreshToken,
      selectRefreshToken(useGlobalStore.getState())
    )
  ) {
    takeOver(shared);
  }
};

/**
 * Replaces the tokens of this device by the refresh token a request issues, for requests that revoke all others
 * (password change). Renewals of every tab wait meanwhile and then take the new pair over, so none of them sends a
 * revoked token, which would end the session.
 * @param issue Sends the request and returns the new refresh token; its errors reach the caller.
 * @returns What came of renewing with the new token.
 */
export const replaceRefreshToken = (
  issue: () => Promise<string | undefined>
): Promise<TokenRenewal> =>
  runInRenewalTurn(async (turn): Promise<TokenRenewal> => {
    if (!turn.isCurrent()) {
      return { status: "discarded" };
    }

    takeOverNewerTokens(turn.session);
    const refreshToken = await issue();

    if (!turn.isCurrent()) {
      return { status: "discarded" };
    }

    if (!refreshToken) {
      return { status: "invalid" };
    }

    // The old pair is dead: keep the new refresh token even if the renewal below gets no answer.
    storeTokens(
      turn.session,
      selectAccessToken(useGlobalStore.getState()) ?? "",
      refreshToken
    );

    return requestRenewal(refreshToken, turn);
  });

/**
 * Ends the session on a request that revokes every token of the account. Renewals of every tab wait meanwhile and
 * find the session ended afterwards, instead of being rejected and announcing that it expired.
 * @param revoke Sends the request; its errors reach the caller.
 * @param end Ends the session; runs before another tab gets its turn.
 */
export const endSessionByRevocation = (
  revoke: () => Promise<unknown>,
  end: () => void
): Promise<void> =>
  runInRenewalTurn(async ({ session }): Promise<void> => {
    takeOverNewerTokens(session);
    await revoke();
    end();
  });
