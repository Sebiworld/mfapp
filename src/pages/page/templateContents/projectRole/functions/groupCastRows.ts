import { CastDto } from "@models/utility-types/performance-dto.model";
import { RoleLayoutNode } from "./buildRoleLayout";

/** Consecutive rows of the list that share one table header; `casts` is empty for rows without a header. */
export interface CastRowGroup {
  nodes: RoleLayoutNode[];
  /** Columns of the header in order of the largest cast set of the group. */
  casts: CastDto[];
}

/**
 * Casts a node shows as columns in one list row. Nodes that also list portraits without a cast keep their own
 * labels and so count as having none.
 * @param node Layout node of a list row.
 * @returns The casts in column order; none for teasers and rows with portraits.
 */
const getRowCasts = (node: RoleLayoutNode): CastDto[] =>
  node.kind === "teaser" || node.portraits.length > 0
    ? []
    : node.columns.map((column) => column.cast);

/**
 * Tells whether every cast of one list is also in the other (compared by cast id).
 * @param small Casts that must all be found.
 * @param large Casts searched.
 * @returns `true` when `small` lies inside `large`.
 */
const isSubset = (small: CastDto[], large: CastDto[]): boolean =>
  small.every((cast) => large.some((c) => c.id === cast.id));

/**
 * Groups the rows of a list in order for shared headers. A group is a run of rows whose cast sets lie inside one
 * another (compared by cast id); its header shows the largest set in that set's order and a row with fewer casts
 * leaves the missing columns empty. A row with a cast the header lacks, or with disjoint casts, starts a new
 * group. A row without casts ends the group and stands alone without a header.
 * @param nodes Layout nodes of the rows in page order.
 * @returns The groups in page order.
 */
export const groupCastRows = (nodes: RoleLayoutNode[]): CastRowGroup[] => {
  const groups: CastRowGroup[] = [];

  for (const node of nodes) {
    const casts = getRowCasts(node);
    const last = groups[groups.length - 1];

    if (!casts.length) {
      groups.push({ nodes: [node], casts: [] });
    } else if (last && last.casts.length && isSubset(casts, last.casts)) {
      last.nodes.push(node);
    } else if (last && last.casts.length && isSubset(last.casts, casts)) {
      last.nodes.push(node);
      last.casts = casts;
    } else {
      groups.push({ nodes: [node], casts });
    }
  }

  return groups;
};
