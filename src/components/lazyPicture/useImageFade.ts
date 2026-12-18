import {
  RefObject,
  SyntheticEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useReducedMotion } from "@utils/hooks/useReducedMotion";

/** Fade of a lazy image: `fading` hides it until it has loaded, `loaded` fades it in. */
type ImageFade = "none" | "fading" | "loaded";

const FADE_CLASSES: Record<ImageFade, string | undefined> = {
  none: undefined,
  fading: "is-fading-in",
  loaded: "is-loaded",
};

interface ImageFadeResult {
  ref: RefObject<HTMLImageElement | null>;
  /** Class that carries the fade state; undefined while nothing is to be shown. */
  fadeClassName: string | undefined;
  onLoad: (event: SyntheticEvent<HTMLImageElement>) => void;
  onError: (event: SyntheticEvent<HTMLImageElement>) => void;
}

/**
 * Fade-in of a lazy image: a lazy image that is not loaded yet and lies below the visible area when it mounts is hidden
 * until it has loaded and then fades in. The classes it sets are styled by `lazyPictureWithoutFallbackStyles`.
 * Eager images, images already in view (they may be the LCP), cached images and reduced motion show at once.
 * @param isLazy True when the image loads lazily.
 * @returns Ref and handlers for the `img` element and the class to add to it.
 */
export const useImageFade = (isLazy: boolean): ImageFadeResult => {
  const isReducedMotion = useReducedMotion();
  const ref = useRef<HTMLImageElement>(null);
  const [fade, setFade] = useState<ImageFade>("none");
  const fadesIn = isLazy && !isReducedMotion;

  // Before the first paint: an image hidden only after it was painted would flicker. Images already in view stay
  // visible: a fade would delay what the visitor is waiting for.
  useLayoutEffect(() => {
    const element = ref.current;

    if (
      fadesIn &&
      element &&
      !element.complete &&
      element.getBoundingClientRect().top >= window.innerHeight
    ) {
      setFade("fading");
    }
  }, [fadesIn]);

  return {
    ref,
    fadeClassName: FADE_CLASSES[fade],
    onLoad: () =>
      setFade((current) => (current === "fading" ? "loaded" : current)),
    // A broken image shows its alternative text instead of staying hidden.
    onError: () => setFade("none"),
  };
};
