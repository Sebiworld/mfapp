import { SxProps, Theme } from "@mui/material";

export const alertsStyles: SxProps<Theme> = {
  display: "flex",
  flexDirection: "column",
  padding: "20px 32px 0 32px",
  gap: "8px",
  alignItems: "center",
};

const CARD_WIDTH = 560;

/**
 * Card for one alert. `--alert-color` and `--alert-on-color` are set on the card element
 * (project colors arrive as `--mf-palette-projectPrimary-*` there), so they never leak.
 */
export const alertItemStyles: SxProps<Theme> = (theme) => ({
  position: "relative",
  display: "flex",
  alignItems: "flex-start",
  gap: "16px",
  boxSizing: "border-box",
  width: `${CARD_WIDTH}px`,
  maxWidth: "100%",
  padding: "14px 16px 14px 14px",
  textAlign: "left",
  color: "var(--mf-palette-text-primary)",
  // The light theme's paper is a light grey; the card is white there.
  "--alert-paper": "var(--mf-palette-common-white)",
  backgroundColor: "var(--alert-paper)",
  border: "1px solid var(--mf-palette-divider)",
  borderLeft: "5px solid var(--alert-color)",
  borderRadius: "8px",
  boxShadow: "0 2px 10px rgba(0, 0, 0, 0.06)",

  ...theme.applyStyles("dark", {
    "--alert-paper": "var(--mf-palette-background-paper)",
  }),

  "&.is-tinted": {
    backgroundColor:
      "color-mix(in srgb, var(--alert-color) 8%, var(--alert-paper))",
  },

  "&.is-closable .alert-body": {
    paddingRight: "28px",
  },

  ".alert-media": {
    flex: "none",
  },

  ".alert-logo": {
    width: "104px",
    height: "104px",
    borderRadius: "6px",
    overflow: "hidden",

    "figure, picture": {
      display: "block",
      width: "100%",
      height: "100%",
      margin: 0,
    },

    img: {
      width: "100%",
      height: "100%",
      objectFit: "cover",
    },
  },

  ".alert-tile": {
    display: "grid",
    placeItems: "center",
    width: "64px",
    height: "64px",
    borderRadius: "8px",
    fontSize: "34px",
    color: "var(--alert-color)",
    backgroundColor:
      "color-mix(in srgb, var(--alert-color) 14%, var(--alert-paper))",
  },

  ".alert-body": {
    flex: "1 1 auto",
    minWidth: 0,
    // Long words without a break opportunity (URLs) would run out of the card on small screens.
    overflowWrap: "anywhere",
  },

  ".alert-eyebrow": {
    marginBottom: "4px",
    fontSize: "12px",
    fontWeight: 700,
    letterSpacing: "0.06em",
    textTransform: "uppercase",
    color: "var(--alert-color)",
  },

  ".alert-title": {
    marginBottom: "6px",
    fontSize: "17px",
    fontWeight: 700,
    lineHeight: 1.3,
  },

  ".alert-severity-label": {
    position: "absolute",
    width: "1px",
    height: "1px",
    margin: "-1px",
    padding: 0,
    overflow: "hidden",
    clip: "rect(0 0 0 0)",
    clipPath: "inset(50%)",
    whiteSpace: "nowrap",
    border: 0,
  },

  ".alert-content": {
    fontSize: "15px",
    lineHeight: 1.45,

    "&>p:first-of-type": {
      marginTop: 0,
    },

    "&>p:last-child": {
      marginBottom: 0,
    },

    a: {
      color: "var(--alert-color)",
    },

    "a.btn.btn, a.btn.btn:hover, a.btn.btn:focus": {
      color: "var(--alert-on-color)",
    },

    ".btn.btn": {
      backgroundColor: "var(--alert-color)",
      transition: "filter 0.2s",
    },

    ".btn.btn:hover, .btn.btn:focus-visible": {
      backgroundColor: "var(--alert-color)",
      filter: "brightness(0.9)",
    },
  },

  ".alert-close": {
    position: "absolute",
    top: "6px",
    right: "6px",
    color: "var(--mf-palette-text-secondary)",
    fontSize: "20px",
  },

  [theme.breakpoints.down("sm")]: {
    flexDirection: "column",
    alignItems: "stretch",
    gap: "12px",
    width: "100%",

    ".alert-logo": {
      width: "100%",
      height: "150px",
    },
  },
});
