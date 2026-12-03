import { keyframes } from "@emotion/react";
import { SxProps, Theme } from "@mui/material";

const REDUCED_MOTION = "@media (prefers-reduced-motion: reduce)";

const fadeIn = keyframes`
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
`;

// Lengths on SVG parts are user units of the logo's viewBox, so the rise scales with the logo.
const rise = keyframes`
  from {
    opacity: 0;
    transform: translateY(40px);
  }

  to {
    opacity: 1;
    transform: none;
  }
`;

const wipeX = keyframes`
  from {
    transform: scaleX(0);
  }

  to {
    transform: scaleX(1);
  }
`;

const shimmer = keyframes`
  from {
    transform: translateX(-100%);
  }

  to {
    transform: translateX(230%);
  }
`;

/**
 * Builds an entrance delay that takes the time an earlier splash already played into account.
 * @param ms Delay from the start of the entrance.
 * @returns CSS time expression.
 */
const entranceDelay = (ms: number): string =>
  `calc(${ms}ms - var(--mf-splash-elapsed, 0ms))`;

/** Square logo with its entrance (letters rise, bar wipes in, "FABRIK" fades in) and the shimmer over the bar. */
export const splashLogoStyles: SxProps<Theme> = (theme) => ({
  position: "relative",
  width: "100%",
  aspectRatio: "1",
  "--splash-shimmer-color": "rgba(255, 255, 255, 0.6)",
  ...theme.applyStyles("dark", {
    "--splash-shimmer-color": "rgba(253, 142, 0, 0.85)",
  }),

  ".mf-logo": {
    position: "absolute",
    inset: 0,
  },

  svg: {
    display: "block",
  },

  // Logo entrance
  ".logo-m, .logo-f, .logo-bar": {
    transformBox: "fill-box",
  },

  ".logo-m": {
    animation: `${rise} 320ms var(--mf-ease-out) calc(var(--i) * 35ms - var(--mf-splash-elapsed, 0ms)) both`,
  },

  ".logo-bar": {
    transformOrigin: "left center",
    animation: `${wipeX} 400ms var(--mf-ease-out) ${entranceDelay(150)} both`,
  },

  ".logo-f": {
    animation: `${fadeIn} 300ms var(--mf-ease-out) ${entranceDelay(250)} both`,
  },

  // Shimmer over the logo bar (bar position and height in percent of the square logo)
  ".logo-shimmer": {
    position: "absolute",
    left: 0,
    right: 0,
    top: "45.02%",
    height: "5.27%",
    overflow: "hidden",
    pointerEvents: "none",
    animation: `${fadeIn} 200ms var(--mf-ease-out) ${entranceDelay(550)} both`,

    "&::before": {
      content: '""',
      position: "absolute",
      top: 0,
      bottom: 0,
      left: 0,
      width: "45%",
      background:
        "linear-gradient(90deg, transparent, var(--splash-shimmer-color) 50%, transparent)",
      transform: "translateX(-100%)",
      animation: `${shimmer} 1.2s linear ${entranceDelay(550)} infinite`,
    },
  },

  [REDUCED_MOTION]: {
    ".logo-m, .logo-f, .logo-bar": {
      animation: "none",
      opacity: 1,
      transform: "none",
    },

    ".logo-shimmer": {
      display: "none",
    },
  },
});
