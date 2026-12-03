import { RefObject, useEffect, useState } from "react";

/**
 * Tells whether a sticky element has reached its `top` offset, so it now stays below the header instead of standing in
 * its place in the page.
 * @param ref Element with `position: sticky` and a `top` offset.
 * @returns `true` while the element is held at its offset.
 */
export const useIsStuck = (ref: RefObject<HTMLElement | null>): boolean => {
  const [isStuck, setIsStuck] = useState(false);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const element = ref.current;
      if (!element) {
        return;
      }

      const stickTop = parseFloat(getComputedStyle(element).top);
      setIsStuck(
        !Number.isNaN(stickTop) &&
          element.getBoundingClientRect().top <= stickTop + 1
      );
    };

    const schedule = () => {
      if (!frame) {
        frame = requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
    };
  }, [ref]);

  return isStuck;
};
