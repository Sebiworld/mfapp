import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { Box, Button, Typography } from "@mui/material";
import { FC, ReactElement, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { LazyPicture } from "@components/lazyPicture/LazyPicture";
import { parseHtml } from "@utils/functions/parseHtml";
import { ProjectRolePortraits } from "./ProjectRolePortraits";
import { ProjectRoleCastRows } from "./ProjectRoleCastRows";
import { RoleLayoutNode } from "../functions/buildRoleLayout";
import { getGroupImageBoxStyle } from "../functions/groupImageSize";
import {
  GROUP_PLACEHOLDER_HEIGHT,
  GROUP_PLACEHOLDER_WIDTH,
  hasGroupImage,
} from "../functions/groupPlaceholder";
import { GroupPlaceholderImage } from "./GroupPlaceholderImage";
import {
  groupListSections,
  ListSectionGroup,
} from "../functions/groupListSections";
import { useRoleView } from "../functions/useRoleView";

interface RoleLayoutNodeViewProps {
  node: RoleLayoutNode;
  /** 0 = page role (no header), 1 = section, 2 and deeper = nested blocks. */
  depth?: number;
}

const HEADINGS = {
  1: { component: "h2", variant: "h3" },
  2: { component: "h3", variant: "h5" },
  3: { component: "h4", variant: "h6" },
} as const;

/**
 * Draws one node of the role layout and, recursively, everything below it: header (title, description, link),
 * portraits, and the sub-roles as sections (depth 1) or blocks (deeper).
 * @param node Layout node from `buildRoleLayout`.
 * @param depth Nesting level; the page role is 0.
 */
export const RoleLayoutNodeView: FC<RoleLayoutNodeViewProps> = ({
  node,
  depth = 0,
}) => {
  const { t } = useTranslation();
  const { view, linkTo } = useRoleView();
  const { role } = node;
  const isTeaser = node.kind === "teaser";
  const isSection = depth === 1;
  // A role that shows sub-roles is a group: its title links to the page with only those; a role without them gets
  // the "more" button.
  const isGroup = node.children.length > 0;

  const title = useMemo(
    () => (role.title ? parseHtml(role.title) : null),
    [role.title]
  );

  const description = useMemo(
    () => (role.description ? parseHtml(role.description) : null),
    [role.description]
  );

  // A teaser shows the group image, or the placeholder when the team has none (a non-empty list shows nothing). The
  // box takes its final size from the dimensions, so the text below does not move when the picture arrives.
  const hasImage = !!role.main_image?.basename;
  const isPlaceholder = !hasImage && !hasGroupImage(role);
  const boxStyle = isTeaser
    ? hasImage
      ? getGroupImageBoxStyle(role.main_image?.width, role.main_image?.height)
      : getGroupImageBoxStyle(GROUP_PLACEHOLDER_WIDTH, GROUP_PLACEHOLDER_HEIGHT)
    : undefined;

  const isList = view === "list";
  const portraits = isList ? (
    <ProjectRoleCastRows nodes={[node]} />
  ) : (
    <ProjectRolePortraits node={node} />
  );

  // In the list a role with cast columns and no sub-roles is one row that carries the role name; no heading.
  if (isList && depth >= 2 && node.kind === "cast_columns") {
    return <ProjectRoleCastRows nodes={[node]} showName />;
  }

  if (depth === 0) {
    return (
      <>
        {portraits}
        <RoleLayoutChildren nodes={node.children} depth={1} isList={isList} />
      </>
    );
  }

  const heading = HEADINGS[Math.min(depth, 3) as 1 | 2 | 3];

  return (
    <Box
      data-testid={isSection ? "role-section" : "project-subrole"}
      id={isSection ? `role-${role.id}` : undefined}
      className={[
        "project-subrole",
        `kind-${node.kind}`,
        `depth-${Math.min(depth, 3)}`,
        isSection ? "role-section" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {isTeaser && (hasImage || isPlaceholder) && (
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
              image={role.main_image}
              sizes={[{ width: 800 }]}
              placeholder={false}
            />
          )}
        </Box>
      )}

      {title && (
        <Typography
          component={heading.component}
          variant={heading.variant}
          className="subrole-title"
        >
          {isGroup && role.url ? (
            <Link className="subrole-title-link" to={linkTo(role.url)}>
              {title}
              <ArrowForwardIcon className="subrole-link-icon" />
            </Link>
          ) : (
            title
          )}
        </Typography>
      )}

      {description && (
        <Box className="subrole-description content-block">{description}</Box>
      )}

      {role.url && !isGroup && (
        <Box className="subrole-actions">
          <Button
            variant="outlined"
            color="contrast"
            size="small"
            component={Link}
            to={linkTo(role.url)}
          >
            {t("page_card.btn_more")}
          </Button>
        </Box>
      )}

      {portraits}

      <RoleLayoutChildren
        nodes={node.children}
        depth={depth + 1}
        isList={isList}
      />
    </Box>
  );
};

/** Roles of a deeper level that are one list row each; rows that follow each other can share a table header. */
interface CastRowsGroup {
  kind: "cast_rows";
  nodes: RoleLayoutNode[];
}

/**
 * Joins sections that are drawn as one list row each (`cast_columns` below the first level in the list) and follow
 * each other into one group, so they can share a header.
 * @param groups Groups of the children in page order.
 */
const mergeListRows = (
  groups: ListSectionGroup[]
): (ListSectionGroup | CastRowsGroup)[] => {
  const merged: (ListSectionGroup | CastRowsGroup)[] = [];

  for (const group of groups) {
    const isRow =
      group.kind === "section" && group.nodes[0].kind === "cast_columns";
    const last = merged[merged.length - 1];

    if (isRow && last?.kind === "cast_rows") {
      last.nodes.push(group.nodes[0]);
    } else if (isRow) {
      merged.push({ kind: "cast_rows", nodes: [group.nodes[0]] });
    } else {
      merged.push(group);
    }
  }

  return merged;
};

interface RoleLayoutChildrenProps {
  nodes: RoleLayoutNode[];
  depth: number;
  isList: boolean;
}

/**
 * Sub-roles in order; teasers that follow each other form one wrapping row. In the list, sections of the first
 * level that are one row each follow each other as one list without headings.
 * @param nodes Child layout nodes to draw.
 * @param depth Nesting level of the children (1 = sections).
 * @param isList True in the list view.
 */
const RoleLayoutChildren = ({
  nodes,
  depth,
  isList,
}: RoleLayoutChildrenProps): ReactElement | null => {
  if (!nodes.length) {
    return null;
  }

  const groups =
    isList && depth === 1
      ? groupListSections(nodes)
      : groupListSections(nodes).flatMap((group) =>
          group.kind === "teasers"
            ? [group]
            : group.nodes.map((n) => ({ kind: "section" as const, nodes: [n] }))
        );

  const segments = isList && depth >= 2 ? mergeListRows(groups) : groups;

  return (
    <Box className={depth === 1 ? "subroles-container" : "subrole-blocks"}>
      {segments.map((group) => {
        const key = group.nodes[0].role.id;

        if (group.kind === "rows") {
          return (
            <Box
              className="subrole-blocks list-rows"
              data-testid="role-list-rows"
              key={key}
            >
              <ProjectRoleCastRows nodes={group.nodes} showName />
            </Box>
          );
        }

        if (group.kind === "cast_rows") {
          return <ProjectRoleCastRows key={key} nodes={group.nodes} showName />;
        }

        if (group.kind === "teasers") {
          return (
            <Box className="teaser-group" key={key}>
              {group.nodes.map((child) => (
                <RoleLayoutNodeView
                  key={child.role.id}
                  node={child}
                  depth={depth}
                />
              ))}
            </Box>
          );
        }

        return (
          <RoleLayoutNodeView key={key} node={group.nodes[0]} depth={depth} />
        );
      })}
    </Box>
  );
};
