import { Box, Typography } from "@mui/material";
import { CSSProperties, FC, ReactElement } from "react";
import { RoleLayoutNode } from "../functions/buildRoleLayout";
import { CastRowGroup, groupCastRows } from "../functions/groupCastRows";
import { useCastTable } from "../functions/useCastTable";
import { ProjectRoleList } from "./ProjectRoleList";

interface ProjectRoleCastRowsProps {
  /** Layout nodes that follow each other as rows of the list, in page order. */
  nodes: RoleLayoutNode[];
  /** Put the role name at the start of each row. */
  showName?: boolean;
}

interface CastTableProps {
  group: CastRowGroup;
  showName: boolean;
}

/**
 * One table: a sticky header with the cast names above the rows that share them. The name column (when the rows
 * carry the role name) is left empty in the header.
 * @param group Rows with the casts of the header.
 * @param showName True when the rows start with the role name.
 */
const CastTable: FC<CastTableProps> = ({ group, showName }) => {
  const firstCastColumn = showName ? 2 : 1;

  return (
    <Box
      className={`role-cast-table${showName ? " has-name" : ""}`}
      data-testid="role-cast-table"
      role="table"
      style={{ "--role-cast-count": group.casts.length } as CSSProperties}
    >
      <Box
        className="role-cast-header"
        data-testid="role-cast-header"
        role="row"
      >
        <Box className="role-cast-header-inner" role="presentation">
          {group.casts.map((cast, index) => (
            <Typography
              component="span"
              className="role-cast-header-title"
              role="columnheader"
              aria-colindex={index + firstCastColumn}
              key={cast.id}
            >
              {cast.title}
            </Typography>
          ))}
        </Box>
      </Box>

      {group.nodes.map((node) => (
        <ProjectRoleList
          key={node.role.id}
          node={node}
          showName={showName}
          headerCasts={group.casts}
        />
      ))}
    </Box>
  );
};

/**
 * Rows of the list view. In table width, rows with the same casts share one sticky header with the cast names
 * and carry no label of their own; otherwise (and for rows without casts) each row shows its own labels.
 * @param nodes Layout nodes that follow each other as rows.
 * @param showName Put the role name at the start of each row.
 */
export const ProjectRoleCastRows: FC<ProjectRoleCastRowsProps> = ({
  nodes,
  showName = false,
}): ReactElement => {
  const isTable = useCastTable();

  if (!isTable) {
    return (
      <>
        {nodes.map((node) => (
          <ProjectRoleList key={node.role.id} node={node} showName={showName} />
        ))}
      </>
    );
  }

  return (
    <>
      {groupCastRows(nodes).map((group) =>
        group.casts.length ? (
          <CastTable
            key={group.nodes[0].role.id}
            group={group}
            showName={showName}
          />
        ) : (
          group.nodes.map((node) => (
            <ProjectRoleList
              key={node.role.id}
              node={node}
              showName={showName}
            />
          ))
        )
      )}
    </>
  );
};
