import { GlobalStore } from "../global.store";

export const selectIsPartInitialized = (key: string) => (state: GlobalStore) =>
  state.intializedParts?.[key];
export const selectIsInitialized = (state: GlobalStore) =>
  state.intializedParts &&
  Object.values(state.intializedParts).every((value) => value);
export const selectSessionVersion = (state: GlobalStore): number =>
  state.sessionVersion ?? 0;
export const selectAreCookiesAllowed = (state: GlobalStore) =>
  state.areCookiesAllowed;
