import ViewList from "@mui/icons-material/ViewList";
import ViewModule from "@mui/icons-material/ViewModule";
import { ToggleButton, ToggleButtonGroup } from "@mui/material";
import { FC } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { parseRoleView, RoleView, withRoleView } from "../functions/roleView";
import { rememberPositionBeforeSwitch } from "../functions/roleStartScroll";

/**
 * Switches a role page between cards and list. Only the `ansicht` parameter changes (other parameters such as
 * `season` stay), and the history entry is replaced so Back leaves the page instead of undoing the switch. The page
 * keeps its place; it scrolls up to the switch only when it is further down.
 * Below `sm` only the icons show (the buttons keep their names for assistive technology).
 */
export const ProjectRoleViewToggle: FC = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const view = parseRoleView(searchParams);
  const handleChange = (
    _event: React.MouseEvent<HTMLElement>,
    next: RoleView | null
  ) => {
    // Pressing the active button gives null: keep the current view.
    if (!next || next === view) {
      return;
    }

    // The router would scroll to the top after the change; instead the page goes up only as far as needed for the
    // switch to stand right below the header, and never down (see `useRoleViewScroll`).
    rememberPositionBeforeSwitch();
    setSearchParams(withRoleView(searchParams, next), {
      replace: true,
      preventScrollReset: true,
    });
  };

  return (
    <ToggleButtonGroup
      className="role-view-toggle"
      data-testid="project-role-view-toggle"
      size="small"
      exclusive
      value={view}
      onChange={handleChange}
      aria-label={t("role.view_label")}
    >
      <ToggleButton value="cards" aria-label={t("role.view_cards")}>
        <ViewModule className="toggle-icon" fontSize="small" />
        <span className="toggle-text">{t("role.view_cards")}</span>
      </ToggleButton>
      <ToggleButton value="list" aria-label={t("role.view_list")}>
        <ViewList className="toggle-icon" fontSize="small" />
        <span className="toggle-text">{t("role.view_list")}</span>
      </ToggleButton>
    </ToggleButtonGroup>
  );
};
