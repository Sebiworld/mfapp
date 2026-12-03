import { Box } from "@mui/material";
import { FC, ReactNode, useRef } from "react";
import { useIsStuck } from "../functions/useIsStuck";
import { ProjectRoleViewToggle } from "./ProjectRoleViewToggle";

interface ProjectRoleToolbarProps {
  /** Controls shown before the cards/list switch (the season menu); only while the toolbar sticks. */
  actions?: ReactNode;
}

/**
 * Row with the cards/list switch for role pages that have no jump bar. Like the bar it stays below the app header
 * while the page scrolls.
 * @param props.actions Controls shown before the cards/list switch, while the toolbar sticks.
 */
export const ProjectRoleToolbar: FC<ProjectRoleToolbarProps> = ({
  actions,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const isStuck = useIsStuck(ref);

  return (
    <Box
      ref={ref}
      className={isStuck ? "role-toolbar stuck" : "role-toolbar"}
      data-testid="project-role-toolbar"
    >
      {isStuck && actions}
      <ProjectRoleViewToggle />
    </Box>
  );
};
