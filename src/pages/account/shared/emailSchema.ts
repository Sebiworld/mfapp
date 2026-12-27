import { TFunction } from "i18next";
import { z } from "zod";

/** Only catches typing mistakes; the backend decides which addresses are valid. */
const EMAIL_PATTERN = /^\s*[^\s@]+@[^\s@]+\.[^\s@]+\s*$/;

/**
 * Schema of a required e-mail address.
 * @param t Translation.
 * @returns The schema.
 */
export const createEmailSchema = (t: TFunction): z.ZodType<string, string> =>
  z
    .string()
    .trim()
    .min(1, t("account.field_error.required"))
    .regex(EMAIL_PATTERN, t("account.field_error.invalid_email"));
