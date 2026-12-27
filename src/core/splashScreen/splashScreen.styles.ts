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

const fadeOut = keyframes`
  from {
    opacity: 1;
  }

  to {
    opacity: 0;
  }
`;

const messageIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(4px);
  }

  to {
    opacity: 1;
    transform: none;
  }
`;

/**
 * Builds an entrance delay that takes the time an earlier splash already played into account.
 * @param ms Delay from the start of the entrance.
 * @returns CSS time expression.
 */
const entranceDelay = (ms: number): string =>
  `calc(${ms}ms - var(--mf-splash-elapsed, 0ms))`;

export const splashScreenStyles: SxProps<Theme> = (theme) => ({
  // Layer
  position: "fixed",
  inset: 0,
  zIndex: 10000,
  backgroundColor: theme.vars.palette.background.default,
  color: theme.vars.palette.text.primary,

  ".splash-content": {
    position: "absolute",
    inset: 0,
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-start",
    alignItems: "center",
    gap: "32px",
    padding: "32px",
  },

  ".logo-container": {
    display: "flex",
    flexDirection: "column",
    flex: "0 0 auto",
    width: "200px",
    maxWidth: "100%",
    height: "50vh",
    justifyContent: "flex-end",
  },

  ".message-container": {
    flex: "1 1 auto",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "flex-start",
    textAlign: "center",
    lineHeight: 1.2,
    width: "400px",
    maxWidth: "100%",

    ".title": {
      lineHeight: 1.2,
      marginBottom: "16px",
    },
  },

  // Loading messages share one grid cell, so the old one fades out where the new one fades in.
  ".messages": {
    display: "grid",
    width: "240px",
    maxWidth: "100%",
    animation: `${fadeIn} 300ms var(--mf-ease-out) ${entranceDelay(300)} both`,
  },

  ".splash-message": {
    gridArea: "1 / 1",
    transition: "opacity 150ms var(--mf-ease-out)",

    // Same values as in `index.html`, so the hand-over does not move the greeting. A long name breaks anywhere.
    "&.is-greeting": {
      fontSize: "1.125rem",
      overflowWrap: "anywhere",
    },

    "&.is-leaving": {
      opacity: 0,
    },

    "&.is-entering": {
      animation: `${messageIn} 200ms var(--mf-ease-out) 110ms both`,
    },
  },

  ".message-block": {
    animation: `${messageIn} 300ms var(--mf-ease-out) ${entranceDelay(450)} both`,
  },

  // Exit: the whole splash fades out; the page below is usable at once.
  "&.is-exiting": {
    pointerEvents: "none",
    animation: `${fadeOut} 150ms var(--mf-ease-out) both`,
  },

  [REDUCED_MOTION]: {
    ".messages, .message-block": {
      animation: "none",
      opacity: 1,
      transform: "none",
    },

    ".splash-message.is-entering": {
      animationName: `${fadeIn}`,
    },
  },
});
