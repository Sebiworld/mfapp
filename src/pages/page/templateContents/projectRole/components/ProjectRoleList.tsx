import { Box, Typography } from "@mui/material";
import { FC, ReactElement, useMemo } from "react";
import { Link } from "react-router";
import { LazyPicture } from "@components/lazyPicture/LazyPicture";
import { ProjectPortraitWithRoles } from "@models/project-role/project-portrait-dto.model";
import { getSeparableTitle } from "@utils/functions/getSeparableTitle";
import { parseHtml } from "@utils/functions/parseHtml";
import { CastDto } from "@models/utility-types/performance-dto.model";
import { RoleLayoutNode } from "../functions/buildRoleLayout";
import { useRoleView } from "../functions/useRoleView";
import { usePortraitPlaceholder } from "./usePortraitPlaceholder";

interface PersonProps {
  portrait: ProjectPortraitWithRoles;
  showRoles?: boolean;
}

/** Small round image and the name of one person; with `showRoles` also the roles the person plays here. */
const ProjectRoleListPerson: FC<PersonProps> = ({
  portrait,
  showRoles = false,
}) => {
  const placeholderUrl = usePortraitPlaceholder(portrait);

  const name = useMemo(
    () => parseHtml(getSeparableTitle(portrait)),
    [portrait]
  );

  const roles = useMemo(
    () =>
      showRoles
        ? portrait.projectRoles
            .filter((r) => !!r.title)
            .map((r) => r.title)
            .join(", ")
        : "",
    [portrait.projectRoles, showRoles]
  );

  return (
    <Box className="role-list-person" data-testid="project-role-list-person">
      <Box className="role-list-avatar">
        <LazyPicture
          image={portrait.main_image}
          sizes={[{ width: 96 }]}
          placeholder={placeholderUrl}
        />
      </Box>
      <Typography component="span" className="role-list-person-name">
        {name}
      </Typography>
      {roles && (
        <Typography component="span" className="role-list-person-role">
          {parseHtml(roles)}
        </Typography>
      )}
    </Box>
  );
};

interface ProjectRoleListProps {
  node: RoleLayoutNode;
  /** Put the role name at the start of the row (roles without a heading of their own). */
  showName?: boolean;
  /**
   * Columns of the table header above the row. The casts then sit in the column of their cast id, a missing cast
   * leaves its column empty, and the cells carry no label of their own.
   */
  headerCasts?: CastDto[];
}

/**
 * Compact cast list of one layout node: one row for a role with cast columns (name, then per cast image and name),
 * one row per person for a portrait grid (image, name, role). Teasers and empty nodes show nothing.
 * @param node Layout node from `buildRoleLayout`.
 * @param showName Show the role name at the start of the row.
 * @param headerCasts Columns of the shared header, when the list is a table.
 */
export const ProjectRoleList: FC<ProjectRoleListProps> = ({
  node,
  showName = false,
  headerCasts,
}): ReactElement | null => {
  const { linkTo } = useRoleView();
  const { role } = node;

  const name = useMemo(
    () => (role.title ? parseHtml(role.title) : null),
    [role.title]
  );

  const hasColumns = node.columns.length > 0;
  const hasPortraits = node.portraits.length > 0;

  if (node.kind === "teaser" || (!hasColumns && !hasPortraits)) {
    return null;
  }

  const isTable = !!headerCasts?.length;
  // The header counts the name column whenever rows carry names, so a row without a title (an empty name cell) keeps
  // its cast cells in the same columns as the header.
  const firstCastColumn = showName ? 2 : 1;

  return (
    <Box
      component="ul"
      className="project-role-list"
      data-testid="project-role-list"
      role={isTable ? "rowgroup" : undefined}
    >
      {hasPortraits &&
        node.portraits.map((portrait) => (
          <Box
            component="li"
            className="role-list-row"
            data-testid="project-role-list-row"
            key={portrait.id}
          >
            <ProjectRoleListPerson portrait={portrait} showRoles />
          </Box>
        ))}

      {hasColumns && (
        <Box
          component="li"
          className="role-list-row"
          data-testid="project-role-list-row"
          role={isTable ? "row" : undefined}
        >
          {showName && name && (
            <Typography
              component="span"
              className="role-list-name"
              role={isTable ? "rowheader" : undefined}
              aria-colindex={isTable ? 1 : undefined}
            >
              {role.url ? (
                <Link to={linkTo(role.url)} className="role-list-name-link">
                  {name}
                </Link>
              ) : (
                name
              )}
            </Typography>
          )}

          <Box
            className="role-list-casts"
            role={isTable ? "presentation" : undefined}
          >
            {node.columns.map((column) => {
              const index = isTable
                ? (headerCasts?.findIndex((c) => c.id === column.cast.id) ?? -1)
                : -1;

              return (
                <Box
                  className="role-list-cast"
                  data-testid="project-role-list-cast"
                  key={column.cast.id}
                  role={isTable ? "cell" : undefined}
                  aria-colindex={isTable ? index + firstCastColumn : undefined}
                  style={isTable ? { gridColumn: index + 1 } : undefined}
                >
                  {!isTable && (
                    <Typography
                      component="span"
                      className="role-list-cast-title"
                    >
                      {column.cast.title}
                    </Typography>
                  )}
                  {column.portraits.map((portrait) => (
                    <ProjectRoleListPerson
                      key={portrait.id}
                      portrait={portrait}
                      showRoles={node.showRoleInCard}
                    />
                  ))}
                </Box>
              );
            })}
          </Box>
        </Box>
      )}
    </Box>
  );
};
