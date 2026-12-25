/** Pages of the account flows: returning to one of them after signing in makes no sense. */
const ACCOUNT_PATHS =
  /^\/(?:anmelden|registrieren|passwort-vergessen|passwort-zuruecksetzen)(?:\/|$)/i;

/**
 * Turns a remembered "return to" value into a path of this site. Anything that could lead elsewhere (another origin,
 * protocol-relative or script addresses) and the account pages themselves become the home page.
 * @param value Remembered path, of any type.
 * @returns Path with query and hash, or `/`.
 */
export const toInternalPath = (value: unknown): string => {
  if (typeof value !== "string" || !value.startsWith("/")) {
    return "/";
  }

  try {
    const url = new URL(value, window.location.origin);

    // The parser drops tabs and line breaks and reads backslashes as slashes, so the parsed result is checked.
    if (
      url.origin !== window.location.origin ||
      url.pathname.startsWith("//") ||
      ACCOUNT_PATHS.test(url.pathname)
    ) {
      return "/";
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
};
