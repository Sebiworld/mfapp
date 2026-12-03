import { SxProps } from "@mui/material";

/**
 * The logo appears only after 300 ms: a fast answer shows no loading state at all. The 300 ms count from the moment
 * the splash screen is gone, so the logo does not show up under the fading splash; `is-waiting` keeps it hidden
 * until then. With reduced motion the delay stays and only the fade goes (not after the splash).
 */
export const logoLoaderStyles: SxProps = {
  display: "flex",
  justifyContent: "center",
  padding: "64px 16px",
  animation:
    "mf-fade-in 200ms var(--mf-ease-out) var(--logo-loader-delay, 300ms) both",

  "@media (prefers-reduced-motion: reduce)": {
    animation: "mf-fade-in 1ms linear var(--logo-loader-delay, 300ms) both",
  },

  // After the splash screen there is nothing to wait for: the logo goes on right away.
  "&.is-immediate": {
    animation: "mf-fade-in 200ms var(--mf-ease-out) both",

    "@media (prefers-reduced-motion: reduce)": {
      animation: "none",
    },
  },

  // The logo of an earlier loader is already fully shown.
  "&.is-continued": {
    animation: "none",
    opacity: 1,
  },

  "&.is-waiting": {
    animation: "none",
    opacity: 0,
  },

  // The entrance of the logo starts together with the delay of the fade-in.
  ".logo-loader-logo": {
    width: "160px",
    maxWidth: "100%",
  },
};
