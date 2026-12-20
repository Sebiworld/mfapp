import { PermissionDto, RoleDto } from "@models/user-dto.model";
import { GlobalStore } from "../global.store";

export const selectCurrentUser = (state: GlobalStore) => state.user;
export const selectIsLoggedIn = (state: GlobalStore) =>
  !!state.user?.isLoggedIn;
export const selectRoles = (state: GlobalStore): RoleDto[] =>
  state.user?.roles || [];
export const selectPermissions = (state: GlobalStore): PermissionDto[] =>
  state.user?.permissions || [];
export const selectUserHash = (state: GlobalStore) => state.user?.hash;

export const selectNickname = (state: GlobalStore) => state.nickname;

export const selectRefreshToken = (state: GlobalStore) => state.refreshToken;
export const selectAccessToken = (state: GlobalStore) => state.accessToken;

/**
 * Tells whether the store holds a login (tokens or a signed-in user).
 * @param state Store state.
 * @returns `true` with stored credentials.
 */
export const hasStoredLogin = (state: GlobalStore): boolean =>
  !!(state.accessToken || state.refreshToken || state.user?.isLoggedIn);

/**
 * Tells whether a stored login has not been confirmed by the backend yet: before the first user request of this
 * visit has answered, or while the backend could not be reached. Until then the stored pages, projects, menus and
 * colours may belong to an account whose session has ended, so they must not be shown.
 * @param state Store state.
 * @returns `true` while stored credentials wait for a check.
 */
export const selectIsAwaitingStoredLogin = (state: GlobalStore): boolean =>
  hasStoredLogin(state) &&
  (!state.intializedParts?.auth || !!state.storedLoginUnreachable);

/**
 * Tells whether the check of a stored login failed because the backend could not be reached.
 * @param state Store state.
 * @returns `true` while a retry is needed before the stored login's data may be shown.
 */
export const selectIsStoredLoginUnreachable = (state: GlobalStore): boolean =>
  hasStoredLogin(state) && !!state.storedLoginUnreachable;
