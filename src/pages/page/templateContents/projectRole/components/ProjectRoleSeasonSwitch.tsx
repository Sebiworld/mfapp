import { Box, Button } from "@mui/material";
import { FC } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { ProjectSeasonDto } from "@models/project-role/project-season-dto.model";
import { withSeasonParam } from "../functions/roleView";

interface ProjectRoleSeasonSwitchProps {
  /** Seasons to choose from, in display order. */
  seasons: ProjectSeasonDto[];
  /** Id of the season the page shows. */
  currentSeasonId?: number;
}

/**
 * Row of buttons above the role view, one per season. It scrolls away with the page; once the bar or toolbar sticks,
 * the season menu there takes over. Each button is a link to the same page with only `season` changed (the chosen
 * view and any other parameter stay), so the season is in the address, Back returns to the previous season and a
 * link can be opened in a new tab.
 * @param props.seasons Seasons to choose from.
 * @param props.currentSeasonId Id of the season now shown.
 */
export const ProjectRoleSeasonSwitch: FC<ProjectRoleSeasonSwitchProps> = ({
  seasons,
  currentSeasonId,
}) => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();

  return (
    <Box
      className="season-selection"
      data-testid="project-role-season-switch"
      role="group"
      aria-label={t("role.season_label")}
    >
      {seasons.map((season) => {
        const isCurrent = season.id === currentSeasonId;

        return (
          <Button
            key={season.id}
            component={Link}
            // The page stays where it is; a shorter season may make the browser clamp the position.
            preventScrollReset
            to={{
              search: `?${withSeasonParam(searchParams, season.id).toString()}`,
            }}
            color="inherit"
            className={isCurrent ? "season-option current" : "season-option"}
            aria-current={isCurrent ? "true" : undefined}
          >
            {season.title}
          </Button>
        );
      })}
    </Box>
  );
};
