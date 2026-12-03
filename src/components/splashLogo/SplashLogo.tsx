import { ReactElement } from "react";
import { Box } from "@mui/material";
import { MfLogo } from "@components/mfLogo/MfLogo";
import { useReducedMotion } from "@utils/hooks/useReducedMotion";
import { splashLogoStyles } from "./splashLogo.styles";

export interface SplashLogoProps {
  /** `true` adds the shimmer over the logo bar (never with reduced motion). */
  shimmer?: boolean;
}

/**
 * The vertical logo with the entrance animation of the splash screen. It fills the width of its container as a
 * square. With reduced motion it stands still.
 * @param shimmer Adds the shimmer over the logo bar.
 * @returns The logo.
 */
export const SplashLogo = ({ shimmer }: SplashLogoProps): ReactElement => {
  const reduceMotion = useReducedMotion();

  return (
    <Box className="logo-wrap" sx={splashLogoStyles}>
      <MfLogo layout="vertical"></MfLogo>
      {shimmer && !reduceMotion && <Box className="logo-shimmer" />}
    </Box>
  );
};
