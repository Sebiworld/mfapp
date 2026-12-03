export type RoleView = "cards" | "list";

export const ROLE_VIEW_PARAM = "ansicht";
const LIST_VALUE = "liste";

/**
 * Reads the view from the address. Anything but `?ansicht=liste` (missing or unknown value) means cards.
 * @param searchParams Query parameters of the current address.
 */
export const parseRoleView = (searchParams: URLSearchParams): RoleView =>
  searchParams.get(ROLE_VIEW_PARAM) === LIST_VALUE ? "list" : "cards";

/**
 * Returns the query parameters for the given view; the other parameters (e.g. `season`) stay as they are.
 * @param searchParams Query parameters of the current address.
 * @param view View to switch to.
 */
export const withRoleView = (
  searchParams: URLSearchParams,
  view: RoleView
): URLSearchParams => {
  const next = new URLSearchParams(searchParams);
  if (view === "list") {
    next.set(ROLE_VIEW_PARAM, LIST_VALUE);
  } else {
    next.delete(ROLE_VIEW_PARAM);
  }
  return next;
};

/** Part of a path up to its roles page, with or without trailing slash, e.g. "/projekte/annie/rollen"; undefined without one. */
export const getRolesBase = (path: string): string | undefined =>
  /^(.*?\/rollen)(?:\/|$)/.exec(path)?.[1];

/**
 * Adds the list view to a link to a role page of the same project, so the visitor stays in the list.
 * Cards view, links to other projects and absolute URLs stay as they are.
 * @param to Link target (path with optional query and hash).
 * @param currentPath Path of the page the link is on.
 * @param searchParams Query parameters of the current address.
 */
export const withViewParam = (
  to: string,
  currentPath: string,
  searchParams: URLSearchParams
): string => {
  if (parseRoleView(searchParams) !== "list" || !to.startsWith("/")) {
    return to;
  }

  const hashIndex = to.indexOf("#");
  const hash = hashIndex >= 0 ? to.slice(hashIndex) : "";
  const withoutHash = hashIndex >= 0 ? to.slice(0, hashIndex) : to;
  const queryIndex = withoutHash.indexOf("?");
  const path = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash;
  const query = queryIndex >= 0 ? withoutHash.slice(queryIndex + 1) : "";

  const base = getRolesBase(path);
  if (!base || base !== getRolesBase(currentPath)) {
    return to;
  }

  const next = withRoleView(new URLSearchParams(query), "list");
  return `${path}?${next.toString()}${hash}`;
};

export const SEASON_PARAM = "season";

/**
 * Returns the query parameters for the given season; the other parameters (e.g. the view) stay as they are.
 * @param searchParams Query parameters of the current address.
 * @param seasonId Id of the season to show.
 */
export const withSeasonParam = (
  searchParams: URLSearchParams,
  seasonId: number | undefined
): URLSearchParams => {
  const next = new URLSearchParams(searchParams);
  next.set(SEASON_PARAM, String(seasonId ?? ""));
  return next;
};
