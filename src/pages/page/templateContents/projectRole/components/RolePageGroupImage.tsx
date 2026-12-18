import { Box } from "@mui/material";
import { FC } from "react";
import { LazyPicture } from "@components/lazyPicture/LazyPicture";
import { getGroupImageBoxStyle } from "../functions/groupImageSize";
import {
  GROUP_PLACEHOLDER_HEIGHT,
  GROUP_PLACEHOLDER_WIDTH,
  hasGroupImage,
} from "../functions/groupPlaceholder";
import { GroupPlaceholderImage } from "./GroupPlaceholderImage";
import { ProjectRoleDto } from "@models/project-role/project-role-dto.model";

interface RolePageGroupImageProps {
  role?: ProjectRoleDto;
}

/**
 * Group image of a team that has a page of its own, shown above the title. The box takes its final size from the
 * image's own dimensions (kept in shape, at most the group image size, never enlarged), so nothing moves when the picture
 * arrives. A team without a group image shows its placeholder in a box of the placeholder's size. Renders nothing when
 * the role is not shown as a group image.
 * @param role Role whose page is shown.
 */
export const RolePageGroupImage: FC<RolePageGroupImageProps> = ({ role }) => {
  if (!role || role.display !== "group_image") {
    return null;
  }

  const image = role.main_image;
  const isPlaceholder = !hasGroupImage(role);

  if (!isPlaceholder && !image?.basename) {
    return null;
  }

  const width = isPlaceholder ? GROUP_PLACEHOLDER_WIDTH : (image?.width ?? 0);
  const height = isPlaceholder
    ? GROUP_PLACEHOLDER_HEIGHT
    : (image?.height ?? 0);
  const boxStyle = getGroupImageBoxStyle(width, height);

  return (
    <Box className="page-group-image" data-testid="role-group-image">
      <Box
        className={["group-image", boxStyle ? "has-size" : ""]
          .filter(Boolean)
          .join(" ")}
        style={boxStyle}
      >
        {isPlaceholder ? (
          <GroupPlaceholderImage roleId={role.id} />
        ) : (
          <LazyPicture
            image={image}
            sizes={[{ width: 800 }]}
            placeholder={false}
          />
        )}
      </Box>
    </Box>
  );
};
