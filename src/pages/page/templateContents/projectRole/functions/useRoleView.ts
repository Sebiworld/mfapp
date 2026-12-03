import { useCallback } from "react";
import { useLocation, useSearchParams } from "react-router";
import { parseRoleView, RoleView, withViewParam } from "./roleView";

/**
 * Current view of the role page and a link builder that keeps the list view for role pages of the same project.
 */
export const useRoleView = (): {
  view: RoleView;
  linkTo: (to: string) => string;
} => {
  const [searchParams] = useSearchParams();
  const { pathname } = useLocation();

  const linkTo = useCallback(
    (to: string) => withViewParam(to, pathname, searchParams),
    [pathname, searchParams]
  );

  return { view: parseRoleView(searchParams), linkTo };
};
