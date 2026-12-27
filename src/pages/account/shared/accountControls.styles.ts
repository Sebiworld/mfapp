import { SxProps, Theme } from "@mui/material";

/** Immediate feedback on press; the request itself may take a moment. */
export const accountButtonStyles = {
  minHeight: "44px",
  transition: "transform 160ms cubic-bezier(0.23, 1, 0.32, 1)",

  "&:active": {
    transform: "scale(0.97)",
  },

  "@media (prefers-reduced-motion: reduce)": {
    "&:active": {
      transform: "none",
    },
  },
};

/**
 * Red for text that reaches the contrast minimum in both colour schemes.
 * @param theme App theme.
 * @returns Style with the colour.
 */
export const dangerText = (theme: Theme): object => ({
  color: theme.vars.palette.error.dark,

  ...theme.applyStyles("dark", {
    color: theme.vars.palette.error.light,
  }),
});

/** A field with its label above it; part of the field itself, so it looks the same inside dialogs. */
export const accountFieldStyles: SxProps<Theme> = (theme) => ({
  position: "relative",
  display: "flex",
  flexDirection: "column",
  gap: "6px",

  "& > .MuiFormLabel-root": {
    alignSelf: "flex-start",
    fontSize: "0.9375rem",
    fontWeight: "bold",
    lineHeight: 1.45,
    color: theme.vars.palette.text.primary,

    "&.Mui-error": dangerText(theme),
  },

  ".MuiInputBase-root": {
    minHeight: "48px",
  },

  ".MuiFormHelperText-root": {
    marginInline: 0,
    fontSize: "0.875rem",

    // The theme's error red is too pale for small text on the card.
    "&.Mui-error": dangerText(theme),
  },

  // Large enough to hit with a finger.
  ".account-password-toggle": {
    width: "44px",
    height: "44px",
  },

  // On the label row, but after the field in the tab order.
  ".account-field-action": {
    position: "absolute",
    top: 0,
    right: 0,
    fontSize: "0.9375rem",
    lineHeight: 1.45,

    a: {
      display: "block",
      // A larger target that does not reach into the field.
      paddingTop: "8px",
      marginTop: "-8px",
      paddingBottom: "4px",
      marginBottom: "-4px",
    },
  },
});

/**
 * Accent colour for text and symbols that reaches the contrast minimum in both colour schemes.
 * @param theme App theme.
 * @returns Style with the colour.
 */
export const accentText = (theme: Theme): object => ({
  color: theme.vars.palette.primary.dark,

  ...theme.applyStyles("dark", {
    color: theme.vars.palette.primary.main,
  }),
});
