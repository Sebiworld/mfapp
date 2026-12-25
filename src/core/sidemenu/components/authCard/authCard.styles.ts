import { SxProps, Theme } from "@mui/material";

/** Greeting and name read as one sentence in the same large size. */
const GREETING_SIZE = "2.375rem";

export const authCardStyles: SxProps<Theme> = (theme) => ({
  // Starts on the same line as the menu entries (list item plus button padding).
  padding: "6px 32px 0 48px",

  ".greeting": {
    fontSize: GREETING_SIZE,
    fontWeight: 400,
    lineHeight: 1.04,
    overflowWrap: "anywhere",
  },

  ".username": {
    display: "block",
    fontWeight: 800,
    hyphens: "auto",
  },

  ".actions": {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    marginTop: "16px",
    paddingBottom: "12px",
    borderBottom: `1px solid ${theme.vars.palette.divider}`,
  },

  ".actions .MuiButton-root": {
    minWidth: 0,
    minHeight: "44px",
    padding: 0,
    fontSize: theme.typography.body1.fontSize,
    transition: "transform 160ms cubic-bezier(0.23, 1, 0.32, 1)",

    "&.account-link": {
      fontWeight: 700,
    },

    "&.logout": {
      fontWeight: 400,
    },

    "&.Mui-focusVisible": {
      outline: "2px solid currentColor",
      outlineOffset: "2px",
    },

    "&:active": {
      transform: "scale(0.97)",
    },

    "@media (hover: hover) and (pointer: fine)": {
      "&:hover": {
        backgroundColor: "transparent",
        textDecoration: "underline",
        textUnderlineOffset: "3px",
      },
    },
  },

  "@media (prefers-reduced-motion: reduce)": {
    ".actions .MuiButton-root:active": {
      transform: "none",
    },
  },
});
