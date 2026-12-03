import { SxProps, Theme } from "@mui/material";
import {
  GROUP_IMAGE_MAX_HEIGHT,
  GROUP_IMAGE_MAX_WIDTH,
} from "../templateContents/projectRole/functions/groupImageSize";

export const pageContentsStyles: SxProps<Theme> = (theme) => ({
  background: theme.vars.palette.background.default,

  // With the strip card the hero is lower, so the card fits in the first screen. The card's data is requested
  // during app initialization, so the hero usually starts at this height instead of shrinking later.
  // 330px is the strip's height of about 250px plus its margin and some room below it.
  "&:has(.next-performance-card.is-strip) .section-hero": {
    [theme.breakpoints.up("md")]: {
      "--hero-max-height": "max(360px, calc(100svh - 330px))",
    },
  },

  ".page-content": {
    margin: "32px",
    marginBottom: "16px",
    padding: "32px 48px 48px 48px",
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    gap: "16px",
    borderRadius: "sm",
    maxWidth: "1000px",

    [theme.breakpoints.down("sm")]: {
      margin: "16px",
      padding: "16px 24px 24px 24px",
    },

    "&.message": {
      width: 300,
      marginY: "128px",
    },

    ".page-title": {
      marginBottom: "16px",
      lineHeight: "1.05",
    },

    "&>.intro": {
      fontWeight: "bold",
      position: "relative",
      maxWidth: "100%",
      width: "38em",
    },
  },

  // Group image of a team page: above the title box, from its left edge, limited like a team teaser.
  ".page-group-image": {
    margin: "32px 32px 0",

    [theme.breakpoints.down("sm")]: {
      margin: "16px 16px 0",
    },

    ".group-image": {
      width: "auto",
      maxWidth: `min(100%, ${GROUP_IMAGE_MAX_WIDTH}px)`,

      figcaption: {
        display: "none",
      },

      img: {
        width: "auto",
        height: "auto",
        maxWidth: "100%",
        maxHeight: `${GROUP_IMAGE_MAX_HEIGHT}px`,
      },

      // With known dimensions the box has its final size up front; the picture fills it.
      "&.has-size": {
        maxWidth: "100%",

        "figure, picture, img": {
          display: "block",
          width: "100%",
          height: "100%",
          margin: 0,
          objectFit: "contain",
        },
      },
    },
  },

  ".alert": {
    // width: 400,
    mx: "auto",
    marginY: "128px",
  },
});
