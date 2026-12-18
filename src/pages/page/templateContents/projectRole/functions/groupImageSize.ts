/** Largest size in px of a group image, in a team teaser and above the title of a team page. */
export const GROUP_IMAGE_MAX_WIDTH = 560;
export const GROUP_IMAGE_MAX_HEIGHT = 320;

/**
 * Width in px of the box of a group image of the given dimensions: shape kept, at most the group image size, never
 * enlarged.
 * @param width Natural width of the image.
 * @param height Natural height of the image.
 * @returns Width in px.
 */
export const getGroupImageBoxWidth = (width: number, height: number): number =>
  Math.min(
    width,
    GROUP_IMAGE_MAX_WIDTH,
    (GROUP_IMAGE_MAX_HEIGHT * width) / height
  );

/**
 * Inline style of the box that reserves the final space of a group image before it has loaded.
 * @param width Natural width of the image.
 * @param height Natural height of the image.
 * @returns Width and aspect ratio of the box; undefined without both dimensions.
 */
export const getGroupImageBoxStyle = (
  width: number | undefined,
  height: number | undefined
): { width: number; aspectRatio: string } | undefined =>
  width && height && width > 0 && height > 0
    ? {
        width: getGroupImageBoxWidth(width, height),
        aspectRatio: `${width} / ${height}`,
      }
    : undefined;
