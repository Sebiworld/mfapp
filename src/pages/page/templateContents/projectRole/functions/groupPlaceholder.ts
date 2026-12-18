import { ProjectRoleDto } from "@models/project-role/project-role-dto.model";

/** Natural size of the group placeholder images (all four are the same). */
export const GROUP_PLACEHOLDER_WIDTH = 1500;
export const GROUP_PLACEHOLDER_HEIGHT = 650;

const GROUP_PLACEHOLDER_PATHS = [
  "/img/portrait-group/portrait-placeholder-group-1.jpg",
  "/img/portrait-group/portrait-placeholder-group-2.jpg",
  "/img/portrait-group/portrait-placeholder-group-3.jpg",
  "/img/portrait-group/portrait-placeholder-group-4.jpg",
];

/**
 * Placeholder image of a team without a group image. Fixed per role (by its id), so the team looks the same in its
 * teaser and on its own page, and teams with consecutive ids get different images.
 * @param roleId Id of the team's role.
 * @returns Path of the placeholder image.
 */
export const getGroupPlaceholderPath = (roleId: number): string => {
  const count = GROUP_PLACEHOLDER_PATHS.length;
  const index = ((Math.trunc(roleId) % count) + count) % count;
  return GROUP_PLACEHOLDER_PATHS[Number.isFinite(index) ? index : 0];
};

/**
 * True when the role itself has a group image: a single image, or a non-empty list (a role page can deliver the
 * image as a list). An empty list counts as no image.
 * @param role Role to check.
 * @returns True when there is an image to show.
 */
export const hasGroupImage = (
  role: Pick<ProjectRoleDto, "main_image"> | undefined
): boolean => {
  const image = (role as { main_image?: unknown } | undefined)?.main_image;
  return Array.isArray(image)
    ? image.length > 0
    : !!(image as { basename?: string } | undefined)?.basename;
};
