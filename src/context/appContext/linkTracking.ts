import { useLayoutEffect } from "react";
import { MatomoTracker } from "@certible/use-matomo";

/** Kind of link Matomo reports: a link to another site or a file download. */
export type TrackedLinkType = "link" | "download";

/** Schemes Matomo never reports. */
const SKIPPED_SCHEMES =
  /^(?:javascript|vbscript|jscript|mocha|livescript|ecmascript|mailto|tel):/i;

/** Classes that mark a link for Matomo (`matomo_*` or the older `piwik_*`). */
const IGNORE_CLASSES = /(?:^|\s)(?:matomo|piwik)[_-]ignore(?:\s|$)/;
const LINK_CLASSES = /(?:^|\s)(?:matomo|piwik)[_-]link(?:\s|$)/;
const DOWNLOAD_CLASSES = /(?:^|\s)(?:matomo|piwik)[_-]download(?:\s|$)/;

/** File extensions Matomo counts as download by default. */
const DOWNLOAD_EXTENSIONS = new RegExp(
  `\\.(?:${[
    "7z",
    "aac",
    "apk",
    "arc",
    "arj",
    "asc",
    "asf",
    "asx",
    "avi",
    "azw3",
    "bin",
    "csv",
    "deb",
    "dmg",
    "doc",
    "docx",
    "epub",
    "exe",
    "flv",
    "gif",
    "gz",
    "gzip",
    "hqx",
    "ibooks",
    "jar",
    "jpg",
    "jpeg",
    "js",
    "md5",
    "mobi",
    "mp2",
    "mp3",
    "mp4",
    "mpg",
    "mpeg",
    "mov",
    "movie",
    "msi",
    "msp",
    "odb",
    "odf",
    "odg",
    "ods",
    "odt",
    "ogg",
    "ogv",
    "pdf",
    "phps",
    "png",
    "ppt",
    "pptx",
    "qt",
    "qtm",
    "ra",
    "ram",
    "rar",
    "rpm",
    "rtf",
    "sea",
    "sha",
    "sha1",
    "sit",
    "tar",
    "tbz",
    "tbz2",
    "bz",
    "bz2",
    "tgz",
    "torrent",
    "txt",
    "wav",
    "webm",
    "wma",
    "wmv",
    "wpd",
    "xls",
    "xlsx",
    "xml",
    "xz",
    "z",
    "zip",
  ].join("|")})(?:[?&#]|$)`,
  "i"
);

/**
 * Events of a link being opened: `click` for the primary button, `auxclick` for the middle button and
 * `contextmenu` for opening it from the context menu.
 */
const LINK_EVENTS = ["click", "auxclick", "contextmenu"] as const;

/** Mounted views whose content the backend has confirmed as public, with the path they were shown at. */
const publicViews = new Map<symbol, string>();

/**
 * Tells whether the content shown now is public. Links are only reported from such content: the address of a link
 * (e.g. a ticket shop) can name a project that is not released yet. A view counts only at the path it was shown at:
 * right after a navigation the address has changed before the previous view is gone.
 * @returns `true` while a view showing public content is mounted for the current path.
 */
export const isShownContentPublic = (): boolean => {
  const path = window.location.pathname;

  for (const viewPath of publicViews.values()) {
    if (viewPath === path) {
      return true;
    }
  }

  return false;
};

/**
 * Allows link tracking while the calling view shows content the backend has confirmed as public.
 * @param isPublic `true` only for the fresh answer with `is_public === true`.
 */
export const usePublicContentLinkTracking = (isPublic: boolean): void => {
  // A layout effect, so the flag is gone in the same commit as the view, before the next click is handled.
  useLayoutEffect(() => {
    if (!isPublic) {
      return;
    }

    const view = Symbol("public view");
    publicViews.set(view, window.location.pathname);

    return () => {
      publicViews.delete(view);
    };
  }, [isPublic]);
};

/**
 * Removes the `www.` prefix and a trailing dot, as Matomo does when comparing hosts.
 * @param hostName Host name of a link or of the site.
 * @returns The host name to compare.
 */
const normalizeHostName = (hostName: string): string =>
  hostName
    .toLowerCase()
    .replace(/^www\./, "")
    .replace(/\.$/, "");

/**
 * Classifies a link the way Matomo's own link tracking does with its default settings.
 * @param link The clicked link.
 * @param siteHostName Host name of the site; links to it are no outlinks.
 * @returns The kind of link to report, or `null` when it is not reported.
 */
export const getTrackedLinkType = (
  link: HTMLAnchorElement | HTMLAreaElement,
  siteHostName: string
): TrackedLinkType | null => {
  const href = link.href;
  const className = link.getAttribute("class") ?? "";

  if (
    !link.hasAttribute("href") ||
    !href ||
    SKIPPED_SCHEMES.test(href) ||
    IGNORE_CLASSES.test(className)
  ) {
    return null;
  }

  if (LINK_CLASSES.test(className)) {
    return "link";
  }

  if (
    DOWNLOAD_CLASSES.test(className) ||
    link.hasAttribute("download") ||
    DOWNLOAD_EXTENSIONS.test(href)
  ) {
    return "download";
  }

  return normalizeHostName(link.hostname) === normalizeHostName(siteHostName)
    ? null
    : "link";
};

/**
 * Reports outlinks and downloads to Matomo, only while the shown content is public. Matomo's own link tracking
 * cannot be limited like this: once enabled it stays active for the whole visit.
 * @param matomo The tracker, initialized with `enableLinkTracking: false`.
 * @returns Function that removes the listeners again.
 */
export const installLinkTracking = (matomo: MatomoTracker): (() => void) => {
  const onLinkEvent = (event: MouseEvent): void => {
    if (event.type === "auxclick" && event.button !== 1) {
      return;
    }

    if (!isShownContentPublic()) {
      return;
    }

    const link =
      event.target instanceof Element ? event.target.closest("a, area") : null;

    if (!(
      link instanceof HTMLAnchorElement || link instanceof HTMLAreaElement
    )) {
      return;
    }

    const type = getTrackedLinkType(link, window.location.hostname);

    if (type) {
      matomo.push(["trackLink", link.href, type]);
    }
  };

  for (const type of LINK_EVENTS) {
    document.addEventListener(type, onLinkEvent, true);
  }

  return () => {
    for (const type of LINK_EVENTS) {
      document.removeEventListener(type, onLinkEvent, true);
    }
  };
};
