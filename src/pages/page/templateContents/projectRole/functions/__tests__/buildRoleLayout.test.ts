import { describe, expect, it } from "vitest";
import {
  ProjectRoleDto,
  ProjectRoleParticipantDto,
} from "@models/project-role/project-role-dto.model";
import { ProjectPortraitDto } from "@models/project-role/project-portrait-dto.model";
import { CastDto } from "@models/utility-types/performance-dto.model";
import { buildRoleLayout, RoleLayoutNode } from "../buildRoleLayout";

// Cast: the function only reads the fields set here.
const role = (
  fields: Omit<Partial<ProjectRoleDto>, "display"> & {
    id: number;
    display?: unknown;
  }
): ProjectRoleDto =>
  ({
    name: `role-${fields.id}`,
    url: `/projekte/x/rollen/${fields.id}/`,
    title: `Role ${fields.id}`,
    participants: [],
    child_ids: [],
    ...fields,
  }) as unknown as ProjectRoleDto;

const roles = (list: ProjectRoleDto[]): Record<number, ProjectRoleDto> =>
  Object.fromEntries(list.map((r) => [r.id, r]));

const portrait = (id: number): ProjectPortraitDto => ({
  id,
  name: `portrait-${id}`,
  title: `Portrait ${id}`,
});

const portraits = (ids: number[]): Record<number, ProjectPortraitDto> =>
  Object.fromEntries(ids.map((id) => [id, portrait(id)]));

const cast = (id: number): CastDto => ({ id, title: `Cast ${id}` });

const casts = (ids: number[]): Record<number, CastDto> =>
  Object.fromEntries(ids.map((id) => [id, cast(id)]));

const part = (
  portraitIds: number[],
  castIds?: number[],
  extra: Partial<ProjectRoleParticipantDto> = {}
): ProjectRoleParticipantDto => ({
  portrait_ids: portraitIds,
  cast_ids: castIds,
  ...extra,
});

const ids = (list: { id: number }[]): number[] => list.map((i) => i.id);
const columnCastIds = (node: RoleLayoutNode): number[] =>
  node.columns.map((c) => c.cast.id);
const columnPortraitIds = (node: RoleLayoutNode, castId: number): number[] =>
  ids(node.columns.find((c) => c.cast.id === castId)?.portraits ?? []);

// Child cast ids 11-13, adult cast ids 21-22.
const ALL_CASTS = casts([11, 12, 13, 21, 22]);
const ALL_PORTRAITS = portraits([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

describe("buildRoleLayout", () => {
  it("annie role shows only the three child casts", () => {
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2, 3] }),
        role({ id: 2, participants: [part([1, 2, 3], [11, 12, 13])] }),
        role({
          id: 3,
          child_ids: [31],
        }),
        role({ id: 31, participants: [part([4, 5], [21, 22])] }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    const annie = layout?.sections[0];
    expect(annie?.role.id).toBe(2);
    expect(annie?.kind).toBe("cast_columns");
    expect(columnCastIds(annie!)).toEqual([11, 12, 13]);
    expect(annie?.showRoleInCard).toBe(false);
    expect(annie?.children).toEqual([]);
  });

  it("cast group becomes role blocks with adult casts only", () => {
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2, 3] }),
        role({ id: 2, participants: [part([1], [11])] }),
        role({ id: 3, child_ids: [31, 32] }),
        role({ id: 31, participants: [part([4], [21]), part([5], [22])] }),
        role({ id: 32, participants: [part([6], [21]), part([7], [22])] }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    const group = layout?.sections[1];
    expect(group?.role.id).toBe(3);
    expect(group?.kind).toBe("role_blocks");
    expect(group?.columns).toEqual([]);
    expect(ids(group!.children.map((c) => c.role))).toEqual([31, 32]);
    for (const child of group!.children) {
      expect(child.kind).toBe("cast_columns");
      expect(columnCastIds(child)).toEqual([21, 22]);
    }
    expect(columnPortraitIds(group!.children[0], 21)).toEqual([4]);
    expect(columnPortraitIds(group!.children[1], 22)).toEqual([7]);
  });

  it("group without casts becomes portrait grid with role names", () => {
    // Below the page root: the group is one section that shows a flat grid.
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2, 3] }),
        role({ id: 2, child_ids: [21, 22] }),
        role({ id: 21, participants: [part([1, 2])] }),
        role({ id: 22, participants: [part([3])] }),
        role({ id: 3, participants: [part([4], [21])] }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    const orchestra = layout?.sections[0];
    expect(orchestra?.kind).toBe("portrait_grid");
    expect(orchestra?.showRoleInCard).toBe(true);
    expect(orchestra?.columns).toEqual([]);
    expect(orchestra?.children).toEqual([]);
    expect(ids(orchestra!.portraits)).toEqual([1, 2, 3]);
    expect(orchestra!.portraits.map((p) => ids(p.projectRoles))).toEqual([
      [21],
      [21],
      [22],
    ]);
  });

  it("page root without casts becomes one flat grid without sections", () => {
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2, 3, 4], participants: [part([9])] }),
        role({ id: 2, participants: [part([1, 2])] }),
        role({ id: 3, child_ids: [31] }),
        role({ id: 31, participants: [part([3])] }),
        role({ id: 4, display: "hidden", participants: [part([5])] }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    expect(layout?.root.kind).toBe("portrait_grid");
    expect(layout?.root.showRoleInCard).toBe(true);
    expect(layout?.root.children).toEqual([]);
    expect(layout?.sections).toEqual([]);
    expect(ids(layout!.root.portraits)).toEqual([9, 1, 2, 3]);
    expect(layout!.root.portraits.map((p) => ids(p.projectRoles))).toEqual([
      [],
      [2],
      [2],
      [31],
    ]);
  });

  it("page root without casts keeps teasers next to the flat grid", () => {
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2, 3] }),
        role({ id: 2, participants: [part([1])] }),
        role({ id: 3, display: "group_image", participants: [part([2])] }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    expect(layout?.root.kind).toBe("role_blocks");
    expect(ids(layout!.root.portraits)).toEqual([1]);
    expect(layout?.root.showRoleInCard).toBe(true);
    expect(layout?.sections.map((s) => [s.role.id, s.kind])).toEqual([
      [3, "teaser"],
    ]);
  });

  it("keeps a group_image team without portraits when it or a descendant has a group image", () => {
    const image = { basename: "team.jpg" } as never;
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2, 3] }),
        // Backstage: no image of its own, its teams have one; nothing has portraits.
        role({ id: 2, display: "group_image", child_ids: [21, 22] }),
        role({ id: 21, display: "group_image", main_image: image }),
        role({ id: 22, display: "group_image", main_image: image }),
        // Own image, no portraits.
        role({ id: 3, display: "group_image", main_image: image }),
      ]),
      {},
      {},
      undefined
    );

    expect(layout?.sections.map((s) => [s.role.id, s.kind])).toEqual([
      [2, "teaser"],
      [3, "teaser"],
    ]);
  });

  it("keeps the teams of a page root with only group images as teasers", () => {
    const image = { basename: "team.jpg" } as never;
    const layout = buildRoleLayout(
      2,
      roles([
        role({ id: 2, display: "group_image", child_ids: [21, 22] }),
        role({ id: 21, display: "group_image", main_image: image }),
        role({ id: 22, display: "group_image", main_image: image }),
      ]),
      {},
      {},
      undefined
    );

    expect(layout?.sections.map((s) => [s.role.id, s.kind])).toEqual([
      [21, "teaser"],
      [22, "teaser"],
    ]);
  });

  it("shows a group_image team without group image and without portraits as teaser", () => {
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2, 3] }),
        // Backstage: nothing below it has an image or portraits.
        role({ id: 2, display: "group_image", child_ids: [21] }),
        role({ id: 21, display: "group_image" }),
        role({ id: 3, display: "group_image", main_image: [] as never }),
      ]),
      {},
      {},
      undefined
    );

    expect(layout?.sections.map((s) => [s.role.id, s.kind])).toEqual([
      [2, "teaser"],
      [3, "teaser"],
    ]);
  });

  it("shows teasers of a page root without group images, in every season", () => {
    const tree = roles([
      role({ id: 2, display: "group_image", child_ids: [21, 22] }),
      role({ id: 21, display: "group_image" }),
      role({
        id: 22,
        display: "group_image",
        participants: [part([1], undefined, { season_ids: [7] })],
      }),
    ]);

    for (const season of [undefined, 7, 8]) {
      const layout = buildRoleLayout(2, tree, ALL_PORTRAITS, {}, season);
      expect(layout?.sections.map((s) => [s.role.id, s.kind])).toEqual([
        [21, "teaser"],
        [22, "teaser"],
      ]);
    }
  });

  it("does not show a hidden team or the teams below it", () => {
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2, 3] }),
        role({ id: 2, display: "hidden", child_ids: [21] }),
        role({ id: 21, display: "group_image" }),
        role({ id: 3, display: "group_image" }),
      ]),
      {},
      {},
      undefined
    );

    expect(layout?.sections.map((s) => s.role.id)).toEqual([3]);
  });

  it("a forced portraits or by_cast role still shows no team below it as teaser", () => {
    for (const display of ["portraits", "by_cast"]) {
      const layout = buildRoleLayout(
        1,
        roles([
          role({ id: 1, child_ids: [2] }),
          role({
            id: 2,
            display,
            child_ids: [3],
            participants: [part([1], [21])],
          }),
          role({ id: 3, display: "group_image" }),
        ]),
        ALL_PORTRAITS,
        ALL_CASTS,
        undefined
      );

      const forced = layout!.sections[0];
      expect(forced.role.id).toBe(2);
      expect(forced.kind).not.toBe("teaser");
      expect(forced.children).toEqual([]);
    }
  });

  it("keeps a group image team in a season where it has no portraits", () => {
    const image = { basename: "team.jpg" } as never;
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2] }),
        role({
          id: 2,
          display: "group_image",
          main_image: image,
          participants: [part([1], undefined, { season_ids: [7] })],
        }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      8
    );

    expect(layout?.sections.map((s) => s.kind)).toEqual(["teaser"]);
  });

  it("group_image becomes teaser and adds no casts to parent", () => {
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2, 3] }),
        role({ id: 2, participants: [part([1], [21])] }),
        role({ id: 3, display: "group_image", child_ids: [31] }),
        // Team with a cast of its own that must not leak into the page's casts.
        role({ id: 31, participants: [part([4, 5], [11])] }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    expect(layout?.root.kind).toBe("role_blocks");
    const [first, teaser] = layout!.sections;
    expect(first.kind).toBe("cast_columns");
    expect(columnCastIds(first)).toEqual([21]);
    expect(teaser.role.id).toBe(3);
    expect(teaser.kind).toBe("teaser");
    expect(teaser.columns).toEqual([]);
    expect(teaser.portraits).toEqual([]);
    expect(teaser.children).toEqual([]);

    // A parent without any other casts is not turned into cast columns by the teaser.
    const onlyTeaser = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [3] }),
        role({ id: 3, display: "group_image", child_ids: [31] }),
        role({ id: 31, participants: [part([4], [11])] }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );
    expect(onlyTeaser?.root.columns).toEqual([]);
    expect(onlyTeaser?.sections.map((s) => s.kind)).toEqual(["teaser"]);
  });

  it("hidden subtree is skipped everywhere", () => {
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2, 3] }),
        role({ id: 2, participants: [part([1], [21])] }),
        role({ id: 3, child_ids: [31], display: "hidden" }),
        role({ id: 31, participants: [part([4], [11])], display: "hidden" }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    expect(ids(layout!.sections.map((s) => s.role))).toEqual([2]);
    // The hidden subtree's cast 11 does not count for the parent.
    expect(layout?.root.kind).toBe("role_blocks");

    // Only the hidden subtree carries casts: the page has no casts at all.
    const onlyHidden = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2, 3] }),
        role({ id: 2, participants: [part([1])] }),
        role({ id: 3, participants: [part([4], [11])], display: "hidden" }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );
    expect(onlyHidden?.root.kind).toBe("portrait_grid");
    expect(ids(onlyHidden!.root.portraits)).toEqual([1]);
    expect(onlyHidden?.sections).toEqual([]);
  });

  it("a forced role with only teams without people below it is dropped", () => {
    for (const display of ["portraits", "by_cast"]) {
      const layout = buildRoleLayout(
        1,
        roles([
          role({ id: 1, child_ids: [2, 4] }),
          role({ id: 2, display, child_ids: [3] }),
          role({ id: 3, display: "group_image" }),
          role({ id: 4, participants: [part([1], [21])] }),
        ]),
        ALL_PORTRAITS,
        ALL_CASTS,
        undefined
      );

      expect(layout?.sections.map((s) => s.role.id)).toEqual([4]);
    }
  });

  it("a forced role with people only in a team below it is dropped", () => {
    for (const display of ["portraits", "by_cast"]) {
      const layout = buildRoleLayout(
        1,
        roles([
          role({ id: 1, child_ids: [2, 4] }),
          role({ id: 2, display, child_ids: [3] }),
          role({ id: 3, display: "group_image", participants: [part([1])] }),
          role({ id: 4, participants: [part([2], [21])] }),
        ]),
        ALL_PORTRAITS,
        ALL_CASTS,
        undefined
      );

      expect(layout?.sections.map((s) => s.role.id)).toEqual([4]);
    }
  });

  it("an automatic role whose only content is such a forced role is dropped too", () => {
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2, 5] }),
        role({ id: 2, child_ids: [3] }),
        role({ id: 3, display: "portraits", child_ids: [4] }),
        role({ id: 4, display: "group_image" }),
        role({ id: 5, participants: [part([1], [21])] }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    expect(layout?.sections.map((s) => s.role.id)).toEqual([5]);
  });

  it("forced portraits ignores casts", () => {
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2] }),
        role({ id: 2, display: "portraits", child_ids: [21, 22] }),
        role({ id: 21, participants: [part([1], [21])] }),
        role({ id: 22, participants: [part([2], [22])] }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    const forced = layout?.sections[0];
    expect(forced?.kind).toBe("portrait_grid");
    expect(forced?.columns).toEqual([]);
    expect(forced?.children).toEqual([]);
    expect(ids(forced!.portraits)).toEqual([1, 2]);
    expect(forced?.showRoleInCard).toBe(true);
  });

  it("forced by_cast flattens subroles into cast columns", () => {
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2] }),
        role({ id: 2, display: "by_cast", child_ids: [21, 22] }),
        role({ id: 21, participants: [part([1], [21])] }),
        role({ id: 22, participants: [part([2, 3], [21, 22])] }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    const forced = layout?.sections[0];
    expect(forced?.kind).toBe("cast_columns");
    expect(forced?.children).toEqual([]);
    expect(forced?.showRoleInCard).toBe(true);
    expect(columnCastIds(forced!)).toEqual([21, 22]);
    expect(columnPortraitIds(forced!, 21)).toEqual([1, 2, 3]);
    expect(columnPortraitIds(forced!, 22)).toEqual([2, 3]);
    const portrait2 = forced!.columns[0].portraits.find((p) => p.id === 2);
    expect(ids(portrait2!.projectRoles)).toEqual([22]);
  });

  it("root ignores its own display", () => {
    for (const display of ["group_image", "hidden", "portraits"]) {
      const layout = buildRoleLayout(
        2,
        roles([role({ id: 2, display, participants: [part([1], [21])] })]),
        ALL_PORTRAITS,
        ALL_CASTS,
        undefined
      );

      expect(layout?.root.role.id).toBe(2);
      expect(layout?.root.kind).toBe("cast_columns");
      expect(columnCastIds(layout!.root)).toEqual([21]);
    }
  });

  it("season filter drops sections without portraits in that season but keeps teasers", () => {
    const tree = roles([
      role({ id: 1, child_ids: [2, 3, 4] }),
      role({
        id: 2,
        participants: [part([1], [11], { season_ids: [100] })],
      }),
      role({
        id: 3,
        participants: [part([2], [11], { season_ids: [200] })],
      }),
      role({
        id: 4,
        display: "group_image",
        participants: [part([3], undefined, { season_ids: [200] })],
      }),
    ]);

    const first = buildRoleLayout(1, tree, ALL_PORTRAITS, ALL_CASTS, 100);
    // The teaser does not depend on the season.
    expect(first!.sections.map((s) => [s.role.id, s.kind])).toEqual([
      [2, "cast_columns"],
      [4, "teaser"],
    ]);

    const second = buildRoleLayout(1, tree, ALL_PORTRAITS, ALL_CASTS, 200);
    expect(second!.sections.map((s) => [s.role.id, s.kind])).toEqual([
      [3, "cast_columns"],
      [4, "teaser"],
    ]);

    const none = buildRoleLayout(1, tree, ALL_PORTRAITS, ALL_CASTS, 300);
    expect(none?.sections.map((s) => [s.role.id, s.kind])).toEqual([
      [4, "teaser"],
    ]);
  });

  it("portraits without cast appear in every cast column", () => {
    const layout = buildRoleLayout(
      2,
      roles([
        role({
          id: 2,
          participants: [part([1], [21]), part([2], [22]), part([3])],
        }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    expect(layout?.root.kind).toBe("cast_columns");
    expect(columnPortraitIds(layout!.root, 21)).toEqual([1, 3]);
    expect(columnPortraitIds(layout!.root, 22)).toEqual([2, 3]);
  });

  it("placeholder positions stay in grid and columns", () => {
    const grid = buildRoleLayout(
      2,
      roles([
        role({
          id: 2,
          participants: [part([1, -1]), { amount_positions_available: 2 }],
        }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    expect(grid?.root.kind).toBe("portrait_grid");
    const placeholders = grid!.root.portraits.filter((p) => p.id <= 0);
    expect(placeholders).toHaveLength(3);
    expect(new Set(ids(placeholders)).size).toBe(3);
    expect(placeholders.every((p) => p.name === "available-position")).toBe(
      true
    );
    expect(grid?.root.portraits[0].id).toBe(1);

    const columns = buildRoleLayout(
      2,
      roles([
        role({
          id: 2,
          participants: [
            part([1], [21]),
            part([-1], [22]),
            { cast_ids: [22], amount_positions_available: 1 },
          ],
        }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    expect(columns?.root.kind).toBe("cast_columns");
    expect(columnPortraitIds(columns!.root, 21)).toEqual([1]);
    const second = columns!.root.columns[1].portraits;
    expect(second).toHaveLength(2);
    expect(second.every((p) => p.name === "available-position")).toBe(true);
    expect(new Set(ids(second)).size).toBe(2);
  });

  it("tags open positions with the role name like real portraits in a mixed grid", () => {
    // Page root without casts: one flat grid with the role in every card.
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [21, 22] }),
        role({ id: 21, participants: [part([1])] }),
        role({ id: 22, participants: [{ amount_positions_available: 2 }] }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    expect(layout?.root.kind).toBe("portrait_grid");
    expect(layout!.root.portraits).toHaveLength(3);
    expect(layout!.root.portraits.map((p) => ids(p.projectRoles))).toEqual([
      [21],
      [22],
      [22],
    ]);
  });

  it("shows a role with open positions only as placeholders carrying its name", () => {
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2] }),
        role({ id: 2, participants: [{ amount_positions_available: 3 }] }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    const open = layout!.root.portraits;
    expect(layout?.root.kind).toBe("portrait_grid");
    expect(open).toHaveLength(3);
    expect(open.every((p) => p.name === "available-position")).toBe(true);
    expect(open.map((p) => ids(p.projectRoles))).toEqual([[2], [2], [2]]);
  });

  it("shows a role with open positions only as placeholders in every cast column of its block", () => {
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2] }),
        role({ id: 2, child_ids: [21, 22] }),
        role({ id: 21, participants: [part([1], [21]), part([2], [22])] }),
        role({
          id: 22,
          participants: [
            { cast_ids: [21], amount_positions_available: 1 },
            { cast_ids: [22], amount_positions_available: 2 },
          ],
        }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    const blocks = layout!.sections[0].children;
    expect(blocks.map((b) => b.role.id)).toEqual([21, 22]);
    const open = blocks[1];
    expect(open.kind).toBe("cast_columns");
    expect(columnCastIds(open)).toEqual([21, 22]);
    expect(open.columns.map((c) => c.portraits.length)).toEqual([1, 2]);
  });

  it("legacy role with view_type and no display renders automatic", () => {
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2, 3], view_type: "as_block" } as never),
        role({
          id: 2,
          view_type: "subroles_teaser",
          participants: [part([1], [21])],
        } as never),
        role({
          id: 3,
          view_type: "by_cast",
          participants: [part([2])],
        } as never),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    expect(layout?.root.kind).toBe("role_blocks");
    expect(layout?.sections.map((s) => [s.role.id, s.kind])).toEqual([
      [2, "cast_columns"],
      [3, "portrait_grid"],
    ]);
  });

  it("unknown display value is automatic", () => {
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2, 3] }),
        role({ id: 2, display: "carousel", participants: [part([1], [21])] }),
        role({ id: 3, display: 7, participants: [part([2])] }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    expect(layout?.sections.map((s) => [s.role.id, s.kind])).toEqual([
      [2, "cast_columns"],
      [3, "portrait_grid"],
    ]);
  });

  it("three levels nest as role blocks", () => {
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2] }),
        role({ id: 2, child_ids: [21, 22] }),
        role({ id: 21, child_ids: [211, 212] }),
        role({ id: 211, participants: [part([1], [21])] }),
        role({ id: 212, participants: [part([2], [22])] }),
        role({ id: 22, participants: [part([3], [21])] }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    const level1 = layout!.sections[0];
    expect(level1.kind).toBe("role_blocks");
    const [level2a, level2b] = level1.children;
    expect(level2a.role.id).toBe(21);
    expect(level2a.kind).toBe("role_blocks");
    expect(level2b.kind).toBe("cast_columns");
    expect(level2a.children.map((c) => [c.role.id, c.kind])).toEqual([
      [211, "cast_columns"],
      [212, "cast_columns"],
    ]);
    expect(columnCastIds(level2a.children[0])).toEqual([21]);
    expect(columnCastIds(level2a.children[1])).toEqual([22]);
  });

  it("own portraits of a block role stand before its blocks as cast columns", () => {
    const layout = buildRoleLayout(
      2,
      roles([
        role({
          id: 2,
          child_ids: [21],
          participants: [part([1], [21])],
        }),
        role({ id: 21, participants: [part([2], [21])] }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    expect(layout?.root.kind).toBe("role_blocks");
    expect(columnPortraitIds(layout!.root, 21)).toEqual([1]);
    expect(layout?.root.children.map((c) => c.role.id)).toEqual([21]);
  });

  it("ignores portraits and casts missing in the store", () => {
    const layout = buildRoleLayout(
      2,
      roles([
        role({
          id: 2,
          participants: [part([1, 99], [21, 98])],
        }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    expect(layout?.root.kind).toBe("cast_columns");
    expect(columnCastIds(layout!.root)).toEqual([21]);
    expect(columnPortraitIds(layout!.root, 21)).toEqual([1]);
  });

  it("lists the casts of every role in the same order whatever order the data has", () => {
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2, 3, 4] }),
        role({ id: 2, participants: [part([1], [12]), part([2], [11])] }),
        role({ id: 3, participants: [part([3], [11]), part([4], [12])] }),
        role({
          id: 4,
          child_ids: [41],
          participants: [part([5], [13]), part([6], [11, 12])],
        }),
        role({ id: 41, participants: [part([7], [12]), part([8], [13])] }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    const [first, second, third] = layout!.sections;
    expect(columnCastIds(first)).toEqual([11, 12]);
    expect(columnCastIds(second)).toEqual([11, 12]);
    expect(columnCastIds(third)).toEqual([11, 12, 13]);
    expect(columnCastIds(third.children[0])).toEqual([12, 13]);
  });

  it("orders the casts by sort, also against the id order", () => {
    const sorted = {
      11: { ...cast(11), sort: 2 },
      12: { ...cast(12), sort: 0 },
      13: { ...cast(13), sort: 1 },
    };
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2, 3] }),
        role({ id: 2, participants: [part([1], [11]), part([2], [12, 13])] }),
        role({ id: 3, participants: [part([3], [13, 11, 12])] }),
      ]),
      ALL_PORTRAITS,
      sorted,
      undefined
    );

    expect(layout!.sections.map(columnCastIds)).toEqual([
      [12, 13, 11],
      [12, 13, 11],
    ]);
  });

  it("falls back to the id for casts without sort", () => {
    const mixed = {
      11: cast(11),
      12: { ...cast(12), sort: 0 },
      13: cast(13),
    };
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2, 3] }),
        role({ id: 2, participants: [part([1], [13, 11, 12])] }),
        role({ id: 3, participants: [part([2], [12, 13])] }),
      ]),
      ALL_PORTRAITS,
      mixed,
      undefined
    );

    expect(layout!.sections.map(columnCastIds)).toEqual([
      [12, 11, 13],
      [12, 13],
    ]);
  });

  it("orders forced cast columns of a group by cast id too", () => {
    const layout = buildRoleLayout(
      1,
      roles([
        role({ id: 1, child_ids: [2] }),
        role({
          id: 2,
          display: "by_cast",
          child_ids: [21],
          participants: [part([1], [13])],
        }),
        role({ id: 21, participants: [part([2], [11])] }),
      ]),
      ALL_PORTRAITS,
      ALL_CASTS,
      undefined
    );

    expect(columnCastIds(layout!.sections[0])).toEqual([11, 13]);
  });

  it("returns undefined for an unknown root", () => {
    expect(
      buildRoleLayout(5, roles([role({ id: 1 })]), {}, {}, undefined)
    ).toBeUndefined();
  });
});
