import { SxProps, Theme } from "@mui/material";
import { accountButtonStyles } from "./accountControls.styles";

/** What the content of both frames shares. */
const contentStyles = {
  h1: {
    overflowWrap: "anywhere",
  },

  ".account-form": {
    display: "flex",
    flexDirection: "column",
    gap: "18px",
  },

  ".account-links": {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    gap: "8px",
  },

  // Addresses can be longer than the card.
  ".account-text": {
    overflowWrap: "anywhere",
  },

  ".account-button": accountButtonStyles,

  // Spam trap: off-screen instead of display:none, which bots tend to skip.
  ".hp-website": {
    position: "absolute",
    left: "-10000px",
    width: "1px",
    height: "1px",
    overflow: "hidden",
  },
};

export const accountPageStyles: SxProps<Theme> = {
  display: "flex",
  justifyContent: "center",
  padding: "40px 16px 64px",

  ".account-card": {
    width: "100%",
    maxWidth: "30rem",
    alignSelf: "flex-start",
  },

  ".account-card-content": {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    padding: "24px",
  },

  ...contentStyles,

  h1: {
    ...contentStyles.h1,
    fontSize: "1.75rem",
  },
};

export const accountPhotoStyles: SxProps<Theme> = (theme) => ({
  display: "flex",
  justifyContent: "center",
  // Edge to edge on phones, a framed block beside the page background from there on.
  padding: { xs: "0 0 32px", sm: "40px 16px 64px" },

  ".account-duo-frame": {
    containerType: "inline-size",
    width: "100%",
    maxWidth: "60rem",
    alignSelf: "flex-start",
  },

  ".account-duo": {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    background: theme.vars.palette.background.paper,
  },

  ".account-photo": {
    position: "relative",
    display: "flex",
    alignItems: "flex-end",
    minHeight: "150px",
    overflow: "hidden",
    padding: "20px 24px",
    color: theme.vars.palette.common.white,
    background: theme.vars.palette.common.black,

    img: {
      position: "absolute",
      inset: 0,
      width: "100%",
      height: "100%",
      objectFit: "cover",
      objectPosition: "50% 30%",
    },

    // Keeps the line readable over bright parts of the photo.
    "&::after": {
      content: '""',
      position: "absolute",
      inset: 0,
      background:
        "linear-gradient(to top, rgba(0, 0, 0, 0.8), rgba(0, 0, 0, 0.55) 90px, transparent 170px)",
    },

    "& p": {
      position: "relative",
      zIndex: 1,
      margin: 0,
      maxWidth: "10em",
      fontSize: "1.625rem",
      fontWeight: 800,
      lineHeight: 1.1,
      textShadow: "0 1px 10px rgba(0, 0, 0, 0.6)",
    },
  },

  ".account-duo-content": {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    gap: "22px",
    width: "100%",
    maxWidth: "27.5rem",
    margin: "0 auto",
    padding: "32px 28px",
  },

  "@container (min-width: 720px)": {
    ".account-duo": {
      gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
    },

    ".account-photo": {
      minHeight: "470px",
      padding: "32px",

      "& p": {
        fontSize: "2.25rem",
      },
    },
  },

  ...contentStyles,

  h1: {
    ...contentStyles.h1,
    fontSize: "2rem",
    fontWeight: 800,
    lineHeight: 1.1,
  },

  ".account-submit": {
    minHeight: "50px",
    fontSize: "1rem",
  },

  ".account-under": {
    paddingTop: "18px",
    borderTop: "1px solid",
    borderColor: theme.vars.palette.divider,

    a: {
      display: "inline-block",
      paddingBlock: "4px",
      fontWeight: "bold",
    },
  },
});
