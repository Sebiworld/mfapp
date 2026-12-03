import { ImageDto } from "@models/image-dto.model";

/** Frame ratio (width / height) of a gallery without a landscape image: 8:5. */
export const DEFAULT_FRAME_RATIO = 8 / 5;

/** Ratios are compared at this precision, so 16:9 (1.78 -> 1.8) and 3:2 (1.5) are told apart safely. */
const RATIO_STEP = 10;

/**
 * Chooses the ratio of the frame around a gallery's slider: the most common ratio among its landscape images; on a
 * tie the one that appears first. Images of other ratios are shown whole inside this frame.
 * @param images Images of the gallery, in display order.
 * @returns Frame ratio as width / height.
 */
export const getGalleryFrameRatio = (
  images: Pick<ImageDto, "width" | "height">[]
): number => {
  const groups = new Map<number, { ratio: number; count: number }>();

  for (const { width, height } of images) {
    if (!width || !height || width <= height) {
      continue;
    }

    const ratio = width / height;
    const key = Math.round(ratio * RATIO_STEP);
    const group = groups.get(key);

    if (group) {
      group.count += 1;
    } else {
      groups.set(key, { ratio, count: 1 });
    }
  }

  let best: { ratio: number; count: number } | undefined;

  // A Map keeps the order of first appearance, so `>` keeps the first of equally frequent ratios.
  for (const group of groups.values()) {
    if (!best || group.count > best.count) {
      best = group;
    }
  }

  return best?.ratio ?? DEFAULT_FRAME_RATIO;
};
