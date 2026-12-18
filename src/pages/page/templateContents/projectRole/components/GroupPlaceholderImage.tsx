import { Box } from "@mui/material";
import { FC } from "react";
import { lazyPictureWithoutFallbackStyles } from "@components/lazyPicture/components/lazyPictureWithoutFallback.styles";
import { useImageFade } from "@components/lazyPicture/useImageFade";
import {
  GROUP_PLACEHOLDER_HEIGHT,
  GROUP_PLACEHOLDER_WIDTH,
  getGroupPlaceholderPath,
} from "../functions/groupPlaceholder";

interface GroupPlaceholderImageProps {
  roleId: number;
}

/**
 * Decorative stand-in for the group image of a team that has none. It loads and fades in like a real image. The shape
 * comes from the natural size; the space is reserved by the sized box around it (`getGroupImageBoxStyle`).
 * @param roleId Id of the team's role; picks the image.
 */
export const GroupPlaceholderImage: FC<GroupPlaceholderImageProps> = ({
  roleId,
}) => {
  const { ref, fadeClassName, onLoad, onError } = useImageFade(true);

  return (
    <Box component="picture" sx={lazyPictureWithoutFallbackStyles}>
      <img
        ref={ref}
        className={["group-placeholder", fadeClassName]
          .filter(Boolean)
          .join(" ")}
        src={getGroupPlaceholderPath(roleId)}
        alt=""
        width={GROUP_PLACEHOLDER_WIDTH}
        height={GROUP_PLACEHOLDER_HEIGHT}
        loading="lazy"
        decoding="async"
        onLoad={onLoad}
        onError={onError}
      />
    </Box>
  );
};
