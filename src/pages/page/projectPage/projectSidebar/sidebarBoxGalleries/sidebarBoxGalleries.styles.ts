import { SxProps } from "@mui/material";

const ACTION_SIZE = "40px";

/** Previous/next buttons of the gallery: no background, text colour, paler when disabled. */
export const galleryActionStyles: SxProps = {
  ".swiper-action.MuiIconButton-root": {
    width: ACTION_SIZE,
    height: ACTION_SIZE,
    padding: 0,
    borderRadius: "50%",
    backgroundColor: "transparent",
    color: "var(--mf-palette-text-primary)",

    "&:hover": {
      backgroundColor: "transparent",
      opacity: 0.7,
    },

    "&:focus-visible": {
      outline: "2px solid currentColor",
      outlineOffset: "-4px",
    },

    "&.Mui-disabled": {
      color: "var(--mf-palette-text-primary)",
      opacity: 0.3,
    },
  },
};

export const sidebarBoxGalleriesStyles: SxProps = {
  position: "relative",

  // Previous/next buttons in the row of the box title; the title keeps room for them.
  "&>.box-title": {
    paddingRight: `calc(2 * ${ACTION_SIZE})`,
  },

  "&>.box-actions": {
    position: "absolute",
    top: "-2px",
    right: 0,
    display: "flex",
  },

  ...galleryActionStyles,

  // The frame has the ratio of the gallery (`getGalleryFrameRatio`); every image is shown whole inside it, so
  // the box keeps its height while paging.
  ".gallery-frame": {
    position: "relative",
    width: "100%",
    overflow: "hidden",
    marginBottom: "16px",

    ".gallery, .content-gallery-slider, .slider-wrapper, .swiper, .swiper-wrapper, .swiper-slide":
      {
        height: "100%",
        margin: 0,
        padding: 0,
      },

    ".swiper-slide > a, .swiper-slide > button": {
      display: "flex",
      width: "100%",
      height: "100%",
      minWidth: 0,
      padding: 0,
      borderRadius: 0,
    },

    ".lazy-picture, .lazy-picture picture": {
      display: "block",
      width: "100%",
      height: "100%",
    },

    ".lazy-picture img": {
      width: "100%",
      height: "100%",
      objectFit: "contain",
    },
  },
};
