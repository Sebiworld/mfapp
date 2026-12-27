import { SxProps, Theme } from "@mui/material";

/** Shape of the buttons in the footer: high enough for a finger and no wider than needed. */
const footerButtonShape = {
  minHeight: "44px",
  paddingInline: "8px",
  fontSize: "0.9375rem",
  transition: `background-color 160ms ease, transform 160ms cubic-bezier(0.23, 1, 0.32, 1)`,

  "&:active": {
    transform: "scale(0.97)",
  },
};

export const sidemenuStyles: SxProps<Theme> = (theme) => ({
  ".MuiPaper-root": {
    width: "340px",
    maxWidth: "100%",
    background: theme.vars.palette.background.default,
  },

  ".MuiDrawer-content": {
    display: "flex",
    flexDirection: "column",
    gap: "32px",
  },

  ".sidemenu-header": {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    minHeight: "42px",
    borderRight: `3px solid ${theme.vars.palette.divider}`,

    ".header-left": {
      position: "absolute",
      top: 0,
      left: 0,
    },

    ".header-center": {
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      padding: "16px 64px",
    },

    ".header-right": {
      position: "absolute",
      top: 0,
      right: 0,
    },
  },

  ".sidemenu-subheader": {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "8px",
    paddingRight: "10px",
    borderRight: `3px solid ${theme.vars.palette.divider}`,
  },

  ".user-box": {
    paddingTop: "16px",
    alignItems: "center",
    gap: "8px",

    "&>.name": {
      textTransform: "capitalize",
      fontWeight: "bold",
    },
  },

  ".nav-container": {
    "&>.nav-title": {
      padding: "32px 32px 0 32px",
      fontSize: "12px",
      opacity: 0.5,
    },
  },

  // Below the greeting: its line separates already (less room), and the title starts on the same edge.
  ".profile-card + .nav-container > .nav-title": {
    paddingTop: "16px",
    paddingLeft: "48px",
  },

  ".sidemenu-content": {
    flex: "1 1 100px",
    borderRight: `3px solid ${theme.vars.palette.divider}`,
    overflowY: "auto",
    paddingBottom: "24px",
  },

  ".navigation-list": {
    fontSize: "xl",

    "&>li": {
      padding: "0 32px",
    },

    ".MuiListItemIcon-root": {
      minWidth: "40px",
    },

    ".MuiListItemButton-root": {
      justifyContent: "flex-start",

      "&.active": {
        fontWeight: "lg",
      },
    },
  },

  hr: {
    margin: "32px",
    width: "64px",
    maxWidth: "calc(100% - 32px)",
    opacity: 0.5,
    backgroundColor: theme.vars.palette.primary.main,
  },

  ".sidemenu-footer": {
    position: "relative",
    background: theme.vars.palette.background.paper,
    paddingTop: "46px",
    paddingLeft: "32px",
    paddingRight: "32px",
    paddingBottom: "32px",
    textAlign: "center",
    display: "flex",
    flexDirection: "column",
    gap: "16px",

    "&.mode-mitglied-werden, &.mode-login": {
      paddingBottom: "48px",
    },

    "&.mode-login": {
      gap: "4px",
      textAlign: "left",

      ".guest-title": {
        fontSize: "1.375rem",
        fontWeight: 800,
        lineHeight: 1.2,
      },
    },

    ".guest-actions": {
      display: "flex",
      flexWrap: "wrap",
      gap: "10px",
      marginTop: "12px",

      ".MuiButton-root": {
        // Two of the same width; on very narrow screens one per line instead of cut off.
        flex: "1 1 7.5rem",
        ...footerButtonShape,
      },

      ".MuiButton-outlined": {
        borderColor: `rgba(${theme.vars.palette.text.primaryChannel} / 0.42)`,
      },

      // Alone it keeps a button's shape instead of filling the line.
      "&.single .MuiButton-root": {
        flexGrow: 0,
        flexBasis: "10rem",
      },
    },

    "&.mode-mitglied-werden .MuiButton-root": {
      alignSelf: "flex-start",
      width: "10rem",
      ...footerButtonShape,
    },

    "@media (prefers-reduced-motion: reduce)": {
      "&.mode-mitglied-werden .MuiButton-root:active, .guest-actions .MuiButton-root:active":
        {
          transform: "none",
        },
    },

    ".logo-container": {
      position: "relative",
      display: "block",
      margin: "0 auto",
      maxWidth: "100%",
      width: "120px",
    },

    ".section-spacer.section-spacer": {
      "--background-color": theme.vars.palette.background.paper,
      position: "absolute",
      top: "-20px",
      left: 0,
      width: "100%",
    },
  },

  ".version-number": {
    position: "absolute",
    display: "block",
    bottom: "4px",
    fontSize: "12px",
    left: "50%",
    transform: "translateX(-50%)",
    color: theme.vars.palette.text.secondary,
  },
});
