import { RoleLayoutNode } from "./buildRoleLayout";

/** A run of sections in the list view: either rows merged into one list, teasers, or a section with a heading. */
export interface ListSectionGroup {
  kind: "rows" | "teasers" | "section";
  nodes: RoleLayoutNode[];
}

/**
 * True when the section is nothing but its own casts: cast columns without sub-roles. In the list such a role is
 * one row and needs no heading.
 * @param node Section from `buildRoleLayout`.
 */
export const isSingleRowSection = (node: RoleLayoutNode): boolean =>
  node.kind === "cast_columns" &&
  node.columns.length > 0 &&
  node.portraits.length === 0 &&
  node.children.length === 0;

/**
 * Groups the sections of the first level for the list view in page order: two or more consecutive single-row
 * sections become one `rows` group, consecutive teasers one `teasers` group, every other section stands alone. A
 * single-row section between sections with more structure keeps its heading.
 * @param sections Sections of the first level in page order.
 */
export const groupListSections = (
  sections: RoleLayoutNode[]
): ListSectionGroup[] => {
  const groups: ListSectionGroup[] = [];

  for (const section of sections) {
    const kind: ListSectionGroup["kind"] = isSingleRowSection(section)
      ? "rows"
      : section.kind === "teaser"
        ? "teasers"
        : "section";
    const last = groups[groups.length - 1];

    if (last && last.kind === kind && kind !== "section") {
      last.nodes.push(section);
    } else {
      groups.push({ kind, nodes: [section] });
    }
  }

  return groups.flatMap((group) =>
    group.kind === "rows" && group.nodes.length < 2
      ? [{ kind: "section" as const, nodes: group.nodes }]
      : [group]
  );
};

/**
 * Sections that keep their own heading in the list (and so their entry in the jump bar): everything except the
 * sections merged into row lists.
 * @param sections Sections of the first level in page order.
 */
export const getListHeadingSections = (
  sections: RoleLayoutNode[]
): RoleLayoutNode[] =>
  groupListSections(sections)
    .filter((group) => group.kind !== "rows")
    .flatMap((group) => group.nodes);
