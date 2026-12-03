import { Box } from "@mui/material";
import { FC } from "react";
import { ProjectRolePortrait } from "./ProjectRolePortrait";
import { ProjectRoleCastColumns } from "./ProjectRoleCastColumns";
import { RoleLayoutNode } from "../functions/buildRoleLayout";

interface ProjectRolePortraitsProps {
  node: RoleLayoutNode;
}

/**
 * Shows the portraits of one layout node: a flat grid, cast columns, or both for a role with blocks
 * (its own portraits stand before the blocks). Teasers have no portraits.
 * @param node Layout node from `buildRoleLayout`.
 */
export const ProjectRolePortraits: FC<ProjectRolePortraitsProps> = ({
  node,
}) => {
  const hasColumns = node.columns.length > 0;
  const hasPortraits = node.portraits.length > 0;

  if (node.kind === "teaser" || (!hasColumns && !hasPortraits)) {
    return null;
  }

  return (
    <>
      {hasPortraits && (
        <Box
          data-testid="project-role-portraits"
          className="project-role-portraits only-portraits"
        >
          <Box className="portraits-container">
            {node.portraits.map((portrait) => (
              <ProjectRolePortrait key={portrait.id} portrait={portrait} />
            ))}
          </Box>
        </Box>
      )}

      {hasColumns && (
        <Box
          data-testid="project-role-portraits"
          className="project-role-portraits casts-with-portraits"
        >
          <ProjectRoleCastColumns columns={node.columns} />
        </Box>
      )}
    </>
  );
};
