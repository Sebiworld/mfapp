/** Field error codes of the API that have a text of their own. */
const FIELD_ERRORS = [
  "required",
  "invalid_email",
  "privacy_not_accepted",
  "password_too_short",
  "password_edge_spaces",
  "same_email",
  "invalid_date",
];

/**
 * Picks the translation key of a field error code.
 * @param code Code from `fields` of an `invalid_parameters` answer.
 * @returns Key of the text; a general one for an unknown code.
 */
export const fieldErrorKey = (code: string): string =>
  `account.field_error.${FIELD_ERRORS.includes(code) ? code : "invalid"}`;
