import {
  ProjectRoleDto,
  ProjectRolesContainerDto,
} from "@models/project-role/project-role-dto.model";

type RoleEntry = ProjectRoleDto | ProjectRolesContainerDto;

/** Season id for participants that are not bound to a season. */
const DEFAULT_SEASON_ID = 0;

/**
 * Collects the season ids of a role and its sub-roles in order of appearance. Participants without portraits or
 * open positions do not count; hidden and team-teaser sub-trees are left out, since they never change with the
 * season.
 *
 * @param role Role or container whose page is shown; its own display value is ignored.
 * @param projectRoles Roles by id as stored.
 * @returns Season ids; the default season stands for participants without one.
 */
export const getSeasonIds = (
  role: RoleEntry | undefined,
  projectRoles: Record<number, RoleEntry> | undefined
): number[] => {
  const seasonIds = new Set<number>();

  const visit = (current: RoleEntry, path: Set<number>): void => {
    if (path.has(current.id)) {
      return;
    }
    const nextPath = new Set(path).add(current.id);

    const participants = (current as ProjectRoleDto).participants;
    for (const participant of Array.isArray(participants) ? participants : []) {
      if (
        !participant.portrait_ids?.length &&
        !participant.amount_positions_available
      ) {
        continue;
      }

      const ids = participant.season_ids;
      if (!Array.isArray(ids) || !ids.length) {
        seasonIds.add(DEFAULT_SEASON_ID);
      }
      for (const id of Array.isArray(ids) ? ids : []) {
        seasonIds.add(id);
      }
    }

    for (const childId of current.child_ids ?? []) {
      const child = projectRoles?.[childId];
      const display = (child as { display?: unknown } | undefined)?.display;
      if (!child?.id || display === "hidden" || display === "group_image") {
        continue;
      }
      visit(child, nextPath);
    }
  };

  if (role) {
    visit(role, new Set());
  }

  return Array.from(seasonIds);
};
