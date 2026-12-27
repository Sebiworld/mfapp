import { TFunction } from "i18next";
import { z } from "zod";

/** Minimum length the backend accepts; there are no rules about the characters. */
export const PASSWORD_MIN_LENGTH = 10;

/**
 * Schema of a form that sets a new password.
 * @param t Translation.
 * @returns The schema.
 */
export const createNewPasswordSchema = (
  t: TFunction
): z.ZodObject<{ password: z.ZodString }> =>
  z.object({
    password: z
      .string()
      // Checked before the length, like the backend does.
      .refine(
        (password) => password === password.trim(),
        t("account.field_error.password_edge_spaces")
      )
      .min(PASSWORD_MIN_LENGTH, t("account.field_error.password_too_short")),
  });
