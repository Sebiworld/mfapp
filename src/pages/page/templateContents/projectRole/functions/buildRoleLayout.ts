import {
  ProjectRoleDto,
  ProjectRoleParticipantDto,
  ProjectRolesContainerDto,
  RoleDisplay,
} from "@models/project-role/project-role-dto.model";
import {
  ProjectPortraitDto,
  ProjectPortraitWithRoles,
} from "@models/project-role/project-portrait-dto.model";
import { CastDto } from "@models/utility-types/performance-dto.model";
import { i18n } from "@utils/i18n/i18n";

/** One cast column: the cast and the portraits shown below its name. */
export interface ProjectRoleCastColumn {
  cast: CastDto;
  portraits: ProjectPortraitWithRoles[];
}

export type { RoleDisplay };
export type RoleLayoutKind =
  "teaser" | "portrait_grid" | "cast_columns" | "role_blocks";

export interface RoleLayoutNode {
  role: ProjectRoleDto;
  kind: RoleLayoutKind;
  /** Cast columns (cast_columns, role_blocks: the role's own portraits); otherwise empty. */
  columns: ProjectRoleCastColumn[];
  /**
   * Flat portrait list (portrait_grid). A role_blocks node carries here its own portraits
   * without a cast when the role has no own cast column to put them in; otherwise empty.
   */
  portraits: ProjectPortraitWithRoles[];
  /** True for portrait_grid and forced by_cast: the role name belongs on the card. */
  showRoleInCard: boolean;
  /** Sub-roles (role_blocks only). */
  children: RoleLayoutNode[];
}

export interface RolePageLayout {
  root: RoleLayoutNode;
  sections: RoleLayoutNode[];
}

type RoleEntry = ProjectRoleDto | ProjectRolesContainerDto;
type RoleMap = Record<number, RoleEntry>;

/** One visible participant entry of a role: its portraits and the casts it is assigned to. */
interface Entry {
  role: ProjectRoleDto;
  castIds: number[];
  portraitIds: number[];
  placeholders: number;
}

interface Context {
  roles: RoleMap;
  portraits: Record<number, ProjectPortraitDto>;
  casts: Record<number, CastDto>;
  seasonId: number | undefined;
}

const DISPLAYS: readonly string[] = [
  "group_image",
  "portraits",
  "by_cast",
  "hidden",
];

/** The role's own display value; undefined (automatic) when missing or not one of the known values. */
const getDisplay = (role: RoleEntry): RoleDisplay | undefined => {
  const value = (role as { display?: unknown }).display;
  return typeof value === "string" && DISPLAYS.includes(value)
    ? (value as RoleDisplay)
    : undefined;
};

/** True when the participant is not bound to a season, or is bound to the selected one. */
const isParticipantInSeason = (
  participant: ProjectRoleParticipantDto,
  seasonId: number | undefined
): boolean => {
  const seasonIds = participant.season_ids;
  if (!Array.isArray(seasonIds) || !seasonIds.length) {
    return true;
  }
  return !!seasonId && seasonIds.includes(seasonId);
};

/** The role's own participants that show something in the selected season. */
const getOwnEntries = (role: RoleEntry, ctx: Context): Entry[] => {
  const participants = (role as ProjectRoleDto).participants;
  if (!Array.isArray(participants)) {
    return [];
  }

  const entries: Entry[] = [];

  for (const participant of participants) {
    if (!isParticipantInSeason(participant, ctx.seasonId)) {
      continue;
    }

    const portraitIds = (participant.portrait_ids ?? []).filter(
      (id) => typeof id === "number" && (id <= 0 || !!ctx.portraits[id]?.id)
    );
    const placeholders = participant.amount_positions_available || 0;

    if (!portraitIds.length && !placeholders) {
      continue;
    }

    // Cast 0 is the default cast and does not count; casts missing in the store cannot be shown.
    const castIds = (participant.cast_ids ?? []).filter(
      (id) => id > 0 && !!ctx.casts[id]?.id
    );

    entries.push({
      role: role as ProjectRoleDto,
      castIds,
      portraitIds,
      placeholders,
    });
  }

  return entries;
};

/** Child roles that exist in the store, in the order of the child ids. */
const getChildren = (role: RoleEntry, ctx: Context): RoleEntry[] => {
  const children: RoleEntry[] = [];
  for (const id of role.child_ids ?? []) {
    const child = ctx.roles[id];
    if (child?.id) {
      children.push(child);
    }
  }
  return children;
};

/**
 * Entries of a role and all its descendants in document order. Hidden subtrees never count; teaser
 * subtrees count only when asked for (they never contribute casts or portraits to their parents).
 */
const collectEntries = (
  role: RoleEntry,
  ctx: Context,
  includeTeasers: boolean,
  visited: Set<number> = new Set()
): Entry[] => {
  if (visited.has(role.id)) {
    return [];
  }
  const path = new Set(visited).add(role.id);

  const entries = getOwnEntries(role, ctx);

  for (const child of getChildren(role, ctx)) {
    const display = getDisplay(child);
    if (display === "hidden") {
      continue;
    }
    if (display === "group_image" && !includeTeasers) {
      continue;
    }
    entries.push(...collectEntries(child, ctx, includeTeasers, path));
  }

  return entries;
};

/** True when the role itself carries a group image (a single image or a non-empty list). */
const hasGroupImage = (role: RoleEntry): boolean => {
  const image = (role as { main_image?: unknown }).main_image;
  return Array.isArray(image)
    ? image.length > 0
    : !!(image as { basename?: string } | undefined)?.basename;
};

/** True when the role or a descendant (hidden subtrees excluded) has a group image, in any season. */
const hasImageInSubtree = (
  role: RoleEntry,
  ctx: Context,
  visited: Set<number> = new Set()
): boolean => {
  if (visited.has(role.id)) {
    return false;
  }
  if (hasGroupImage(role)) {
    return true;
  }
  const path = new Set(visited).add(role.id);

  return getChildren(role, ctx).some(
    (child) =>
      getDisplay(child) !== "hidden" && hasImageInSubtree(child, ctx, path)
  );
};

/**
 * True when the role has something to show: people in the selected season, or a team teaser with a group image
 * (which does not depend on the season).
 */
const hasContent = (
  role: RoleEntry,
  ctx: Context,
  visited: Set<number> = new Set()
): boolean => {
  if (visited.has(role.id)) {
    return false;
  }
  if (getDisplay(role) === "group_image" && hasImageInSubtree(role, ctx)) {
    return true;
  }
  if (collectEntries(role, ctx, true).length) {
    return true;
  }
  const path = new Set(visited).add(role.id);

  return getChildren(role, ctx).some(
    (child) => getDisplay(child) !== "hidden" && hasContent(child, ctx, path)
  );
};

/** Card for an open position; `id` is zero or negative so it never clashes with a real portrait. */
const placeholderPortrait = (id: number): ProjectPortraitWithRoles => ({
  id,
  name: "available-position",
  title: i18n.t("role.available-position"),
  projectRoles: [],
});

/** Adds the role to the portrait's role list once. */
const tagRole = (
  item: ProjectPortraitWithRoles,
  taggedRole: ProjectRoleDto | undefined
): void => {
  if (taggedRole && !item.projectRoles.some((r) => r.id === taggedRole.id)) {
    item.projectRoles.push(taggedRole);
  }
};

/** Portraits of one column or grid, unique by id. Open positions get ids below the existing ones. */
class PortraitBucket {
  private items = new Map<number, ProjectPortraitWithRoles>();
  private ctx: Context;

  constructor(ctx: Context) {
    this.ctx = ctx;
  }

  add(entry: Entry, taggedRole: ProjectRoleDto | undefined): void {
    for (const portraitId of entry.portraitIds) {
      if (portraitId <= 0) {
        let placeholder = this.items.get(portraitId);
        if (!placeholder) {
          placeholder = placeholderPortrait(portraitId);
          this.items.set(portraitId, placeholder);
        }
        tagRole(placeholder, taggedRole);
        continue;
      }

      const dto = this.ctx.portraits[portraitId];
      let item = this.items.get(portraitId);
      if (!item) {
        item = { ...dto, projectRoles: [] };
        this.items.set(portraitId, item);
      }
      tagRole(item, taggedRole);
    }

    for (let step = 0; step < entry.placeholders; step++) {
      let id = 0;
      while (this.items.has(id)) {
        id--;
      }
      const placeholder = placeholderPortrait(id);
      tagRole(placeholder, taggedRole);
      this.items.set(id, placeholder);
    }
  }

  list(): ProjectPortraitWithRoles[] {
    return Array.from(this.items.values());
  }
}

/** Flat list of all portraits of the entries. Roles are tagged for all but `owner`'s own entries. */
const buildPortraitList = (
  entries: Entry[],
  owner: RoleEntry,
  ctx: Context
): ProjectPortraitWithRoles[] => {
  const bucket = new PortraitBucket(ctx);
  for (const entry of entries) {
    bucket.add(entry, entry.role.id === owner.id ? undefined : entry.role);
  }
  return bucket.list();
};

/**
 * Casts of the entries in one fixed order, so every role of a page lists them the same way: by `sort` (the admin
 * order of the casts), casts without it (data stored before the API delivered it) after those with it, by id.
 */
const getCastIds = (entries: Entry[], ctx: Context): number[] => {
  const castIds = new Set<number>();
  for (const entry of entries) {
    for (const castId of entry.castIds) {
      castIds.add(castId);
    }
  }
  const sortOf = (id: number): number => ctx.casts[id]?.sort ?? Infinity;
  return Array.from(castIds).sort((a, b) => {
    const bySort = sortOf(a) - sortOf(b);
    return Number.isNaN(bySort) || bySort === 0 ? a - b : bySort;
  });
};

/** One column per cast; entries without a cast show in every column. */
const buildColumns = (
  entries: Entry[],
  owner: RoleEntry,
  castIds: number[],
  ctx: Context,
  tagRoles: boolean
): ProjectRoleCastColumn[] =>
  castIds.map((castId) => {
    const bucket = new PortraitBucket(ctx);
    for (const entry of entries) {
      if (!entry.castIds.length || entry.castIds.includes(castId)) {
        bucket.add(
          entry,
          tagRoles && entry.role.id !== owner.id ? entry.role : undefined
        );
      }
    }
    return { cast: ctx.casts[castId], portraits: bucket.list() };
  });

/** Layout node with empty defaults for everything `fields` does not set. */
const node = (
  role: RoleEntry,
  kind: RoleLayoutKind,
  fields: Partial<RoleLayoutNode> = {}
): RoleLayoutNode => ({
  role: role as ProjectRoleDto,
  kind,
  columns: [],
  portraits: [],
  showRoleInCard: false,
  children: [],
  ...fields,
});

/**
 * Builds the layout node of one role and, for automatic roles, of everything below it. A role that is already on
 * the path (a cycle in the data) yields nothing.
 */
const buildNode = (
  role: RoleEntry,
  ctx: Context,
  isRoot: boolean,
  visited: Set<number> = new Set()
): RoleLayoutNode | undefined => {
  if (visited.has(role.id)) {
    return undefined;
  }
  const path = new Set(visited).add(role.id);
  const display = isRoot ? undefined : getDisplay(role);

  if (display === "hidden") {
    return undefined;
  }

  if (!isRoot && !hasContent(role, ctx)) {
    return undefined;
  }

  if (display === "group_image") {
    return node(role, "teaser");
  }

  const entries = collectEntries(role, ctx, false);

  if (display === "portraits") {
    return node(role, "portrait_grid", {
      portraits: buildPortraitList(entries, role, ctx),
      showRoleInCard: true,
    });
  }

  const castIds = getCastIds(entries, ctx);

  if (display === "by_cast") {
    if (!castIds.length) {
      return node(role, "portrait_grid", {
        portraits: buildPortraitList(entries, role, ctx),
        showRoleInCard: true,
      });
    }
    return node(role, "cast_columns", {
      columns: buildColumns(entries, role, castIds, ctx, true),
      showRoleInCard: true,
    });
  }

  // Automatic
  const children: RoleLayoutNode[] = [];
  for (const child of getChildren(role, ctx)) {
    const childNode = buildNode(child, ctx, false, path);
    if (childNode) {
      children.push(childNode);
    }
  }

  const hasTeaser = children.some((c) => hasTeaserNode(c));

  // Without casts a group is one flat grid, also the page root. Teasers cannot join the grid; on the
  // page root they stay as sections next to it so they do not vanish.
  if (!castIds.length) {
    const grid = buildPortraitList(entries, role, ctx);
    if (!hasTeaser) {
      return node(role, "portrait_grid", {
        portraits: grid,
        showRoleInCard: true,
      });
    }
    if (isRoot) {
      return node(role, "role_blocks", {
        portraits: grid,
        showRoleInCard: true,
        children: children.flatMap(collectTeaserNodes),
      });
    }
  }

  const ownEntries = entries.filter((e) => e.role.id === role.id);

  if (!children.length) {
    if (!castIds.length) {
      return node(role, "portrait_grid", {
        portraits: buildPortraitList(ownEntries, role, ctx),
        showRoleInCard: true,
      });
    }
    return node(role, "cast_columns", {
      columns: buildColumns(ownEntries, role, castIds, ctx, false),
    });
  }

  const ownCastIds = getCastIds(ownEntries, ctx);
  if (ownCastIds.length) {
    return node(role, "role_blocks", {
      columns: buildColumns(ownEntries, role, ownCastIds, ctx, false),
      children,
    });
  }

  return node(role, "role_blocks", {
    portraits: buildPortraitList(ownEntries, role, ctx),
    children,
  });
};

/** The teaser nodes of a subtree in document order. */
const collectTeaserNodes = (n: RoleLayoutNode): RoleLayoutNode[] =>
  n.kind === "teaser" ? [n] : n.children.flatMap(collectTeaserNodes);

/** True when the node or a descendant is a teaser. */
const hasTeaserNode = (n: RoleLayoutNode): boolean =>
  n.kind === "teaser" || n.children.some(hasTeaserNode);

/**
 * True when the node or a descendant shows at least one portrait (open positions included); teasers show none.
 * @param node Layout node from `buildRoleLayout`.
 */
export const hasLayoutPortraits = (node: RoleLayoutNode): boolean =>
  node.portraits.length > 0 ||
  node.columns.some((column) => column.portraits.length > 0) ||
  node.children.some(hasLayoutPortraits);

/**
 * Works out how a role page is laid out from the loaded role tree: teaser, portrait grid, cast columns
 * or nested role blocks. Pure; the display value of a role only overrides the automatic choice.
 * All rules count only participants visible in the given season.
 *
 * @param rootId Role (or roles container) whose page is shown. Its own `display` is ignored.
 * @param projectRoles Roles by id as stored.
 * @param projectPortraits Portraits by id as stored.
 * @param projectCasts Casts by id as stored.
 * @param seasonId Selected season; participants bound to other seasons are left out.
 */
export const buildRoleLayout = (
  rootId: number,
  projectRoles: RoleMap,
  projectPortraits: Record<number, ProjectPortraitDto>,
  projectCasts: Record<number, CastDto>,
  seasonId: number | undefined
): RolePageLayout | undefined => {
  const rootRole = projectRoles?.[rootId];
  if (!rootRole?.id) {
    return undefined;
  }

  const ctx: Context = {
    roles: projectRoles,
    portraits: projectPortraits ?? {},
    casts: projectCasts ?? {},
    seasonId,
  };

  const root = buildNode(rootRole, ctx, true);
  if (!root) {
    return undefined;
  }

  return { root, sections: root.children };
};
