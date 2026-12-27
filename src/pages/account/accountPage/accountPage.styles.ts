import { SxProps, Theme } from "@mui/material";
import {
  accentText,
  accountButtonStyles,
  dangerText,
} from "../shared/accountControls.styles";

const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

export const accountOverviewStyles: SxProps<Theme> = (theme) => ({
  containerType: "inline-size",
  width: "100%",
  maxWidth: "47.5rem",
  margin: "0 auto",
  padding: "36px 20px 48px",

  ".account-button": accountButtonStyles,

  ".account-head": {
    display: "flex",
    alignItems: "center",
    gap: "18px",
    marginBottom: "28px",

    ".MuiAvatar-root": {
      width: "64px",
      height: "64px",
      fontSize: "1.75rem",
      fontWeight: 800,
      background: theme.vars.palette.primary.main,
      color: theme.vars.palette.common.black,
    },

    h1: {
      fontSize: "1.875rem",
      fontWeight: 800,
      lineHeight: 1.1,
      hyphens: "auto",
    },

    "& p": {
      color: theme.vars.palette.text.secondary,
    },
  },

  ".account-head-text": {
    minWidth: 0,
    overflowWrap: "anywhere",
  },

  ".account-group": {
    background: theme.vars.palette.background.paper,
    marginBottom: "24px",

    h2: {
      fontSize: "1.25rem",
      fontWeight: 800,
      padding: "20px 24px 8px",
    },
  },

  ".account-row": {
    padding: "0 24px",
  },

  ".account-row + .account-row": {
    borderTop: "1px solid",
    borderColor: theme.vars.palette.divider,
  },

  ".account-row-line": {
    display: "flex",
    alignItems: "center",
    gap: "16px",
    minHeight: "68px",
    padding: "10px 0",

    dl: {
      flex: 1,
      minWidth: 0,
      margin: 0,
    },

    dt: {
      fontSize: "0.875rem",
      lineHeight: 1.35,
      color: theme.vars.palette.text.secondary,
    },

    dd: {
      margin: 0,
      lineHeight: 1.4,
      overflowWrap: "anywhere",
    },
  },

  ".account-action": {
    minWidth: 0,
    paddingInline: "4px",
    fontSize: "0.9375rem",
  },

  ".account-row-line .account-action": accentText(theme),

  ".account-done": {
    margin: "16px 0 0",
    padding: "10px 14px",
    fontSize: "0.9375rem",
    background: theme.vars.palette.Alert.successStandardBg,
    color: theme.vars.palette.Alert.successColor,
  },

  ".account-edit": {
    maxWidth: "27.5rem",
    padding: "4px 0 24px",
    transition: `opacity 180ms ${EASE_OUT}, transform 180ms ${EASE_OUT}`,

    "@starting-style": {
      opacity: 0,
      transform: "translateY(-6px)",
    },

    form: {
      display: "flex",
      flexDirection: "column",
      gap: "18px",
    },
  },

  "@media (prefers-reduced-motion: reduce)": {
    ".account-edit": {
      "@starting-style": {
        transform: "none",
      },
    },
  },

  ".account-edit-actions": {
    display: "flex",
    flexWrap: "wrap",
    gap: "12px",
    marginTop: "2px",

    ".MuiButton-root": {
      paddingInline: "20px",
    },
  },

  ".account-two": {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    gap: "16px",
  },

  "@container (min-width: 560px)": {
    ".account-two": {
      gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
    },
  },

  ".account-note": {
    padding: "14px 24px 18px",
    borderTop: "1px solid",
    borderColor: theme.vars.palette.divider,
    fontSize: "0.9375rem",
    color: theme.vars.palette.text.secondary,
  },

  ".account-end": {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "flex-start",
    columnGap: "28px",
    rowGap: "4px",
    padding: "0 20px",
  },

  ".account-danger": dangerText(theme),
});

export const accountDialogStyles: SxProps<Theme> = (theme) => ({
  ".MuiDialog-paper": {
    width: "min(440px, calc(100vw - 32px))",
    margin: "16px",
    borderRadius: 0,
    padding: "10px 0 6px",
    background: theme.vars.palette.background.paper,
    backgroundImage: "none",
  },

  ".MuiDialogTitle-root": {
    fontSize: "1.375rem",
    fontWeight: 800,
    lineHeight: 1.2,
    paddingBottom: "8px",
  },

  ".MuiDialogContent-root": {
    display: "flex",
    flexDirection: "column",
    gap: "18px",
  },

  form: {
    display: "flex",
    flexDirection: "column",
    gap: "18px",
  },

  ".account-button": accountButtonStyles,

  ".account-dialog-actions": {
    display: "flex",
    flexWrap: "wrap",
    gap: "12px",

    ".MuiButton-root": {
      paddingInline: "20px",
    },
  },

  // The theme's error red is too light for white text.
  ".account-delete": {
    backgroundColor: theme.vars.palette.error.dark,

    "&:hover": {
      backgroundColor: "var(--mf-palette-error-800)",
    },
  },
});
