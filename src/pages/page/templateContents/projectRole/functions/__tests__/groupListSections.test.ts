import { describe, expect, it } from "vitest";
import { RoleLayoutNode } from "../buildRoleLayout";
import {
  getListHeadingSections,
  groupListSections,
  isSingleRowSection,
} from "../groupListSections";

const column = { cast: { id: 1, title: "Cast" }, portraits: [] };

const node = (
  id: number,
  kind: RoleLayoutNode["kind"],
  fields: Partial<RoleLayoutNode> = {}
): RoleLayoutNode => ({
  role: { id, title: `Role ${id}` } as RoleLayoutNode["role"],
  kind,
  columns: kind === "cast_columns" ? [column] : [],
  portraits: [],
  showRoleInCard: false,
  children: [],
  ...fields,
});

const ids = (nodes: RoleLayoutNode[]): number[] => nodes.map((n) => n.role.id);

describe("groupListSections", () => {
  it("merges consecutive single-row sections into one group", () => {
    const groups = groupListSections([
      node(1, "cast_columns"),
      node(2, "cast_columns"),
      node(3, "cast_columns"),
    ]);

    expect(groups.map((g) => g.kind)).toEqual(["rows"]);
    expect(ids(groups[0].nodes)).toEqual([1, 2, 3]);
  });

  it("keeps the order with single rows next to sections that have sub-roles, a grid and teasers", () => {
    const block = node(3, "role_blocks", {
      children: [node(30, "cast_columns")],
    });
    const groups = groupListSections([
      node(1, "cast_columns"),
      node(2, "cast_columns"),
      block,
      node(4, "cast_columns"),
      node(5, "portrait_grid"),
      node(6, "teaser"),
      node(7, "teaser"),
      node(8, "cast_columns"),
    ]);

    expect(groups.map((g) => [g.kind, ids(g.nodes)])).toEqual([
      ["rows", [1, 2]],
      ["section", [3]],
      ["section", [4]],
      ["section", [5]],
      ["teasers", [6, 7]],
      ["section", [8]],
    ]);
  });

  it("keeps the heading of a single-row section that stands alone", () => {
    const groups = groupListSections([
      node(1, "cast_columns"),
      node(2, "role_blocks", { children: [node(20, "cast_columns")] }),
    ]);

    expect(groups.map((g) => g.kind)).toEqual(["section", "section"]);
  });

  it("does not count cast columns with sub-roles or without columns as single rows", () => {
    expect(isSingleRowSection(node(1, "cast_columns"))).toBe(true);
    expect(
      isSingleRowSection(
        node(1, "cast_columns", { children: [node(2, "teaser")] })
      )
    ).toBe(false);
    expect(isSingleRowSection(node(1, "cast_columns", { columns: [] }))).toBe(
      false
    );
    expect(isSingleRowSection(node(1, "portrait_grid"))).toBe(false);
  });

  it("leaves the sections with a heading for the jump bar", () => {
    const sections = [
      node(1, "cast_columns"),
      node(2, "role_blocks", { children: [node(20, "cast_columns")] }),
      node(3, "portrait_grid"),
    ];

    expect(ids(getListHeadingSections(sections))).toEqual([1, 2, 3]);
    expect(
      ids(
        getListHeadingSections([
          node(4, "cast_columns"),
          node(5, "cast_columns"),
          ...sections.slice(1),
        ])
      )
    ).toEqual([2, 3]);
  });
});
