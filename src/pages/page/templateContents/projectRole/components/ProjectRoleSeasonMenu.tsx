import ExpandMore from "@mui/icons-material/ExpandMore";
import { Button, Menu, MenuItem } from "@mui/material";
import { CSSProperties, FC, MouseEvent, useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { ProjectSeasonDto } from "@models/project-role/project-season-dto.model";
import { getProjectColorVars } from "@utils/functions/getProjectColorVars";
import { withSeasonParam } from "../functions/roleView";
import {
  projectRoleSeasonItemStyles,
  projectRoleSeasonMenuPaperStyles,
} from "./projectRoleSeasonMenu.styles";

interface ProjectRoleSeasonMenuProps {
  /** Seasons to choose from, in display order. */
  seasons: ProjectSeasonDto[];
  /** Id of the season the page shows. */
  currentSeasonId?: number;
}

/**
 * Menu that switches the season of a role page; the bar or toolbar shows it while it sticks. The button shows the
 * season now shown; it opens a list of links to the same page with only `season` changed (the chosen view and any
 * other parameter stay). A link, not a state change, so the season is in the address, Back returns to the previous
 * season and a link can be opened in a new tab.
 * @param props.seasons Seasons to choose from.
 * @param props.currentSeasonId Id of the season now shown.
 */
export const ProjectRoleSeasonMenu: FC<ProjectRoleSeasonMenuProps> = ({
  seasons,
  currentSeasonId,
}) => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [colorVars, setColorVars] = useState<CSSProperties>({});
  const menuId = useId();
  const buttonId = useId();
  const isOpen = !!anchor;
  const current = seasons.find((season) => season.id === currentSeasonId);

  const handleOpen = (event: MouseEvent<HTMLElement>) => {
    setColorVars(getProjectColorVars(event.currentTarget));
    setAnchor(event.currentTarget);
  };
  const handleClose = () => setAnchor(null);

  return (
    <>
      <Button
        id={buttonId}
        className="season-menu"
        data-testid="project-role-season-menu"
        color="inherit"
        aria-label={`${t("role.season_label")}: ${current?.title ?? ""}`}
        aria-haspopup="menu"
        aria-controls={isOpen ? menuId : undefined}
        aria-expanded={isOpen ? "true" : undefined}
        endIcon={<ExpandMore className="season-menu-arrow" />}
        onClick={handleOpen}
      >
        <span className="season-menu-label">{current?.title}</span>
      </Button>

      <Menu
        id={menuId}
        anchorEl={anchor}
        open={isOpen}
        onClose={handleClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        transformOrigin={{ vertical: "top", horizontal: "left" }}
        slotProps={{
          paper: { sx: projectRoleSeasonMenuPaperStyles, style: colorVars },
          list: { "aria-labelledby": buttonId },
        }}
      >
        {seasons.map((season) => {
          const isCurrent = season.id === currentSeasonId;
          // Stays on this page: only `season` changes, the chosen view (and any other parameter) is kept.
          const seasonParams = withSeasonParam(searchParams, season.id);

          return (
            <MenuItem
              key={season.id}
              component={Link}
              // The page stays where it is; a shorter season may make the browser clamp the position.
              preventScrollReset
              to={{ search: `?${seasonParams.toString()}` }}
              selected={isCurrent}
              aria-current={isCurrent ? "true" : undefined}
              onClick={handleClose}
              sx={projectRoleSeasonItemStyles}
            >
              {season.title}
            </MenuItem>
          );
        })}
      </Menu>
    </>
  );
};
