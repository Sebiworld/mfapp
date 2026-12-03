import { useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router";
import { getRolesBase } from "./roleView";
import { scrollToRoleStartSettled } from "./roleStartScroll";

interface LastNavigation {
  key: string;
  from: string | null;
  type: string;
}

// The latest navigation of the app; memory only.
let last: LastNavigation | null = null;
let lastPath: string | null = null;
let handledKey: string | null = null;

/**
 * Tells whether two paths belong to role pages of the same project, but are different pages.
 * @param from Path left.
 * @param to Path reached.
 * @returns `true` for two different role pages of one project.
 */
const isWithinRoles = (from: string | null, to: string): boolean => {
  if (!from || from === to) {
    return false;
  }

  const base = getRolesBase(to);

  return !!base && base === getRolesBase(from);
};

/**
 * Remembers where the latest navigation came from. Called while the app renders, so the information is there before
 * any page content reads it; calling it again for the same location changes nothing.
 * @param key Key of the location reached.
 * @param pathname Path of the location reached.
 * @param type Navigation type (`PUSH`, `REPLACE` or `POP`).
 */
const recordNavigation = (
  key: string,
  pathname: string,
  type: string
): void => {
  if (last?.key === key) {
    return;
  }

  last = { key, from: lastPath, type };
  lastPath = pathname;
};

/**
 * Follows the navigation of the whole app (mounted once). For a link from one role page to another of the same
 * project it stops the scroll to the top the router starts: the page stays where it is until the new content stands
 * (see `useScrollToRoleStart`), so it does not run up and jump down again.
 */
export const useTrackNavigation = (): void => {
  const { key, pathname } = useLocation();
  const type = useNavigationType();

  recordNavigation(key, pathname, type);

  useLayoutEffect(() => {
    if (
      last?.key === key &&
      type !== "POP" &&
      isWithinRoles(last.from, pathname)
    ) {
      // An instant scroll to the current position ends the smooth scroll to the top that has just started.
      window.scrollTo({ top: window.scrollY, behavior: "instant" });
    }
  }, [key, pathname, type]);
};

/**
 * Tells whether the latest navigation led from a role page to another role page of the same project (a link in the
 * list, "Mehr dazu", a teaser or the side bar), and was a link click rather than Back/Forward, which restore the
 * old position themselves.
 * @param pathname Path of the page now shown.
 * @returns `true` for such a navigation that has not been handled yet.
 */
const isNavigationWithinRoles = (pathname: string): boolean =>
  !!last &&
  last.key !== handledKey &&
  last.type !== "POP" &&
  isWithinRoles(last.from, pathname);

/**
 * When a role page was reached from another role page of the same project, scrolls so the start of the role content
 * stands right below the header instead of leaving the page at the title image. Waits until the content stands, and
 * runs before the next paint. Other navigations keep scrolling to the top.
 * @param isReady `true` once the content of the page is shown.
 */
export const useScrollToRoleStart = (isReady: boolean): void => {
  const { key, pathname } = useLocation();

  useLayoutEffect(() => {
    if (!isReady || !isNavigationWithinRoles(pathname)) {
      return;
    }

    handledKey = last?.key ?? null;

    return scrollToRoleStartSettled();
  }, [key, pathname, isReady]);
};
