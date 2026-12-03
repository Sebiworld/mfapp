import {
  CSSProperties,
  ReactElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Box } from "@mui/material";
import { useTranslation } from "react-i18next";
import { SplashLogo } from "@components/splashLogo/SplashLogo";
import { useReducedMotion } from "@utils/hooks/useReducedMotion";
import { useSplashGone } from "@core/splashScreen/useSplashGone";
import { registerContentPending } from "@core/splashScreen/splashSignal";
import { logoLoaderStyles } from "./logoLoader.styles";
import {
  joinChain,
  LOGO_LOADER_DELAY_MS,
  LOGO_LOADER_FADE_MS,
  leaveChain,
  markChainVisible,
  readChainElapsed,
  readLogoPosition,
  saveLogoPosition,
} from "./loaderChain";

interface LoaderStyle extends CSSProperties {
  "--logo-loader-delay": string;
  "--mf-splash-elapsed": string;
}

/**
 * Loading state for a content column that has nothing to show yet: the animated logo of the splash screen. While
 * it is mounted the splash screen waits for it (so a direct page load shows the splash first and then the content or
 * this logo, never two logos in a row); the logo is not even drawn until the splash is gone, so its entrance is seen.
 * A short wait shows nothing: the logo shows 300 ms after the splash is gone. A loader that follows another one
 * right away (page, then its content) carries on with the same logo state: no new delay, fade-in or entrance.
 * @returns The loader.
 */
export const LogoLoader = (): ReactElement => {
  const { t } = useTranslation();
  const isSplashGone = useSplashGone();

  // Mounted under the splash screen: the splash has already shown the logo, so it carries on without a delay.
  const [wasSplashUp] = useState(!isSplashGone);

  // Where an earlier loader of the chain stands (time since its logo showed), measured once at the mount.
  const [elapsed] = useState(() => readChainElapsed(performance.now()));

  const [style] = useState<LoaderStyle>(() => {
    const sinceVisible = elapsed ?? -LOGO_LOADER_DELAY_MS;

    return {
      "--logo-loader-delay": `${Math.max(0, -sinceVisible)}ms`,
      "--mf-splash-elapsed": `${wasSplashUp ? 0 : sinceVisible}ms`,
    };
  });

  const isContinued = elapsed !== null && elapsed >= LOGO_LOADER_FADE_MS;

  useEffect(() => {
    joinChain(performance.now(), isSplashGone);

    return () => leaveChain(performance.now());
    // The chain is joined once, with the state at the mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logoRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  // The logo of an earlier loader may have stood elsewhere (page, then the content column of the page): it glides
  // from there to its place instead of jumping. The position is saved when the loader goes away.
  useLayoutEffect(() => {
    const logo = logoRef.current;

    if (!logo) {
      return;
    }

    const from = readLogoPosition(performance.now());
    const to = logo.getBoundingClientRect();

    if (
      from &&
      !reduceMotion &&
      typeof logo.animate === "function" &&
      (Math.abs(from.x - to.x) > 1 || Math.abs(from.y - to.y) > 1)
    ) {
      logo.animate(
        [
          { transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` },
          { transform: "none" },
        ],
        { duration: 300, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
      );
    }

    return () => {
      const rect = logo.getBoundingClientRect();
      saveLogoPosition(rect.width > 0 ? { x: rect.x, y: rect.y } : null);
    };
    // Only when the logo is drawn (the splash is gone); the animation is for the first position.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSplashGone]);

  useEffect(() => {
    if (isSplashGone) {
      markChainVisible(performance.now());
    }
  }, [isSplashGone]);

  useEffect(() => registerContentPending(), []);

  const classNames = [
    "logo-loader",
    isSplashGone ? "" : "is-waiting",
    wasSplashUp ? "is-immediate" : "",
    isContinued ? "is-continued" : "",
  ];

  return (
    <Box
      className={classNames.filter(Boolean).join(" ")}
      data-testid="logo-loader"
      role="status"
      aria-busy="true"
      style={style}
      sx={logoLoaderStyles}
    >
      {isSplashGone && (
        <Box ref={logoRef} className="logo-loader-logo" aria-hidden="true">
          <SplashLogo shimmer />
        </Box>
      )}
      <span className="visually-hidden">{t("general.loading")}</span>
    </Box>
  );
};
