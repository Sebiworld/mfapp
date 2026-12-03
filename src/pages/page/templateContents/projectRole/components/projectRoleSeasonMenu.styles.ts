import { SxProps, Theme } from "@mui/material";

/** Paper of the season list; it sits in a portal outside the role page, so it is styled here. */
export const projectRoleSeasonMenuPaperStyles: SxProps<Theme> = {
  minWidth: "200px",
  maxWidth: "calc(100vw - 32px)",
};

/**
 * Entry of the season list. The shown season is filled with the project colour; the others have no fill and no
 * border, like the inactive entries of the cards/list switch.
 */
export const projectRoleSeasonItemStyles: SxProps<Theme> = (theme) => ({
  minHeight: "44px",
  whiteSpace: "normal",
  textDecoration: "none",
  color: "inherit",
  backgroundColor: "transparent",

  "&.Mui-focusVisible": {
    outline: "2px solid currentColor",
    outlineOffset: "-2px",
  },

  "&.Mui-selected": {
    fontWeight: "bold",
    color: theme.vars.palette.projectPrimary.contrastText,
    backgroundColor: theme.vars.palette.projectPrimary.main,

    "&:hover, &.Mui-focusVisible": {
      backgroundColor: theme.vars.palette.projectPrimary.main,
    },
  },
});
