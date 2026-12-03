import { describe, expect, it } from "vitest";
import { RoleLayoutNode } from "../buildRoleLayout";
import { groupCastRows } from "../groupCastRows";

const castOf = (id: number) => ({ id, title: `Cast ${id}` });

/** Row node showing the given casts; no casts makes a row without columns (e.g. orchestra). */
const row = (id: number, castIds: number[]): RoleLayoutNode => ({
  role: { id, title: `Role ${id}` } as RoleLayoutNode["role"],
  kind: castIds.length ? "cast_columns" : "portrait_grid",
  columns: castIds.map((c) => ({ cast: castOf(c), portraits: [] })),
  portraits: [],
  showRoleInCard: false,
  children: [],
});

const ids = (nodes: RoleLayoutNode[]) => nodes.map((n) => n.role.id);
const castIds = (casts: { id: number }[]) => casts.map((c) => c.id);

describe("groupCastRows", () => {
  it("puts rows with the same casts under one header", () => {
    const groups = groupCastRows([
      row(1, [10, 11]),
      row(2, [10, 11]),
      row(3, [10, 11]),
    ]);

    expect(groups).toHaveLength(1);
    expect(ids(groups[0].nodes)).toEqual([1, 2, 3]);
    expect(castIds(groups[0].casts)).toEqual([10, 11]);
  });

  it("starts a new header when a row has a cast the header lacks", () => {
    const groups = groupCastRows([
      row(1, [10, 11]),
      row(2, [10, 11]),
      row(3, [12, 13]),
      row(4, [12, 13]),
    ]);

    expect(groups.map((g) => ids(g.nodes))).toEqual([
      [1, 2],
      [3, 4],
    ]);
    expect(groups.map((g) => castIds(g.casts))).toEqual([
      [10, 11],
      [12, 13],
    ]);
  });

  it("starts a new header for sets that only overlap", () => {
    const groups = groupCastRows([row(1, [10, 11]), row(2, [11, 12])]);

    expect(groups.map((g) => castIds(g.casts))).toEqual([
      [10, 11],
      [11, 12],
    ]);
  });

  it("keeps a row with fewer casts under the header", () => {
    const groups = groupCastRows([
      row(1, [10, 11]),
      row(2, [10]),
      row(3, [10, 11]),
    ]);

    expect(groups).toHaveLength(1);
    expect(ids(groups[0].nodes)).toEqual([1, 2, 3]);
    expect(castIds(groups[0].casts)).toEqual([10, 11]);
  });

  it("keeps a row with only the second cast under the header", () => {
    const groups = groupCastRows([row(1, [10, 11]), row(2, [11])]);

    expect(groups).toHaveLength(1);
    expect(castIds(groups[0].casts)).toEqual([10, 11]);
  });

  it("shows the largest set when the row with fewer casts comes first", () => {
    const groups = groupCastRows([
      row(1, [11]),
      row(2, [10, 11]),
      row(3, [10]),
    ]);

    expect(groups).toHaveLength(1);
    expect(ids(groups[0].nodes)).toEqual([1, 2, 3]);
    expect(castIds(groups[0].casts)).toEqual([10, 11]);
  });

  it("matches casts by id, not by position", () => {
    const groups = groupCastRows([row(1, [10, 11]), row(2, [11, 10])]);

    expect(groups).toHaveLength(1);
    expect(castIds(groups[0].casts)).toEqual([10, 11]);
  });

  it("gives rows without casts no header and ends the group", () => {
    const groups = groupCastRows([row(1, [10]), row(2, []), row(3, [10])]);

    expect(groups.map((g) => ids(g.nodes))).toEqual([[1], [2], [3]]);
    expect(groups.map((g) => g.casts.length)).toEqual([1, 0, 1]);
  });

  it("gives a row that lists portraits without a cast no header", () => {
    const mixed: RoleLayoutNode = {
      ...row(2, [10]),
      portraits: [{ id: 5 } as RoleLayoutNode["portraits"][number]],
    };
    const groups = groupCastRows([row(1, [10]), mixed]);

    expect(groups.map((g) => g.casts.length)).toEqual([1, 0]);
  });

  it("returns nothing for no rows", () => {
    expect(groupCastRows([])).toEqual([]);
  });
});
