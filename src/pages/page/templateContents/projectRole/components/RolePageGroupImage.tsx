import { Box } from "@mui/material";
import { FC } from "react";
import { LazyPicture } from "@components/lazyPicture/LazyPicture";
import {
  GROUP_IMAGE_MAX_HEIGHT,
  GROUP_IMAGE_MAX_WIDTH,
} from "../functions/groupImageSize";
import { ProjectRoleDto } from "@models/project-role/project-role-dto.model";

interface RolePageGroupImageProps {
  role?: ProjectRoleDto;
}

/**
 * Group image of a team that has a page of its own, shown above the title. The box takes its final size from the
 * image's own dimensions (kept in shape, at most the group image size, never enlarged), so nothing moves when the picture
 * arrives. Renders nothing without an image or when the role is not shown as a group image.
 * @param role Role whose page is shown.
 */
export const RolePageGroupImage: FC<RolePageGroupImageProps> = ({ role }) => {
  const image = role?.main_image;
  if (role?.display !== "group_image" || !image?.basename) {
    return null;
  }

  const { width, height } = image;
  const hasSize = width > 0 && height > 0;
  const boxWidth = hasSize
    ? Math.min(
        width,
        GROUP_IMAGE_MAX_WIDTH,
        (GROUP_IMAGE_MAX_HEIGHT * width) / height
      )
    : undefined;

  return (
    <Box className="page-group-image" data-testid="role-group-image">
      <Box
        className={["group-image", hasSize ? "has-size" : ""]
          .filter(Boolean)
          .join(" ")}
        style={
          hasSize
            ? { width: boxWidth, aspectRatio: `${width} / ${height}` }
            : undefined
        }
      >
        <LazyPicture
          image={image}
          sizes={[{ width: 800 }]}
          placeholder={false}
        />
      </Box>
    </Box>
  );
};
