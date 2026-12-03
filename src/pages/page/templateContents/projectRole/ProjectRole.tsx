import { FC, useEffect, useMemo, useRef, useState } from "react";
import { useGlobalStore } from "@src/store/global.store";
import { Box } from "@mui/material";
import { LogoLoader } from "@components/logoLoader/LogoLoader";
import { LoadingOverlay } from "@components/loadingOverlay/LoadingOverlay";
import { projectRoleStyles } from "./projectRole.styles";
import {
  selectProjectCasts,
  selectProjectPortraits,
  selectProjectRoles,
  selectProjectSeasons,
} from "@src/store/projectRoles/projectRoles.selectors";
import { getSeasonIds } from "./functions/getSeasonIds";
import { RoleLayoutNodeView } from "./components/RoleLayoutNodeView";
import {
  buildRoleLayout,
  hasLayoutPortraits,
} from "./functions/buildRoleLayout";
import { ProjectSeasonDto } from "@models/project-role/project-season-dto.model";
import { isValidArray } from "@utils/functions/isValidArray";
import { useSearchParams } from "react-router";
import { useProjectRolesApi } from "@api/hooks/useProjectRolesApi";
import { ProjectRoleToolbar } from "./components/ProjectRoleToolbar";
import { ProjectRoleJumpBar } from "./components/ProjectRoleJumpBar";
import { ProjectRoleSeasonMenu } from "./components/ProjectRoleSeasonMenu";
import { ProjectRoleSeasonSwitch } from "./components/ProjectRoleSeasonSwitch";
import { parseRoleView } from "./functions/roleView";
import { useScrollToRoleStart } from "./functions/roleNavigation";
import { useRoleViewScroll } from "./functions/useRoleViewScroll";
import { useToggleBesideSeasons } from "./functions/useToggleBesideSeasons";
import { getListHeadingSections } from "./functions/groupListSections";

interface ProjectRoleProps {
  id?: number;
}

export const ProjectRole: FC<ProjectRoleProps> = ({ id }) => {
  const projectRoles = useGlobalStore(selectProjectRoles);
  const projectSeasons = useGlobalStore(selectProjectSeasons);
  const projectPortraits = useGlobalStore(selectProjectPortraits);
  const projectCasts = useGlobalStore(selectProjectCasts);
  const { loadProjectRoles } = useProjectRolesApi();

  const [searchParams] = useSearchParams();

  // Id of the role whose load has ended; the first render of a role counts as loading, so there is no empty frame.
  const [loadedId, setLoadedId] = useState<number | undefined>();
  const isLoading = !!id && loadedId !== id;

  useEffect(() => {
    if (!id) {
      return;
    }

    let cancelled = false;

    const load = async () => {
      await loadProjectRoles(id);

      if (!cancelled) {
        setLoadedId(id);
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [id, loadProjectRoles]);

  const currentRole = useMemo(() => {
    if (!id) {
      return undefined;
    }

    return projectRoles[id];
  }, [id, projectRoles]);

  // Seasons the page can show: those of the role and its visible, non-teaser sub-roles
  // Participants without a season (id 0) show in every season, so they get no switch entry of their own.
  const seasonIds = useMemo(
    () => getSeasonIds(currentRole, projectRoles).filter((id) => id > 0),
    [currentRole, projectRoles]
  );

  const seasons = useMemo(() => {
    return seasonIds.map((id) => {
      const season = projectSeasons[id];

      if (!season?.id) {
        return {
          id,
          name: `season-${id}`,
          title: `Staffel ${id}`,
        } as ProjectSeasonDto;
      }

      return season;
    });
  }, [projectSeasons, seasonIds]);

  const selectedSeasonId = useMemo(() => {
    const searchParam = searchParams?.get("season");
    if (!searchParam) {
      return undefined;
    }

    const numberVal = parseInt(searchParam, 10);
    if (isNaN(numberVal)) {
      return undefined;
    }

    return numberVal;
  }, [searchParams]);

  const currentSeasonId = useMemo(() => {
    if (!isValidArray(seasons) || !seasons.length) {
      return undefined;
    }

    if (seasons.length === 1) {
      return seasons[0]?.id;
    }

    const season = seasons.find((s) => s?.id === selectedSeasonId);
    if (season?.id) {
      return season.id;
    }

    return seasons[0]?.id;
  }, [seasons, selectedSeasonId]);

  const isSeasonSelectable = useMemo(
    () => !!seasons?.length && seasons.length >= 2,
    [seasons.length]
  );

  const layout = useMemo(
    () =>
      id
        ? buildRoleLayout(
            id,
            projectRoles,
            projectPortraits,
            projectCasts,
            currentSeasonId
          )
        : undefined,
    [id, projectRoles, projectPortraits, projectCasts, currentSeasonId]
  );

  // Cards and list differ only for portraits: a page of teasers alone has nothing to switch.
  const hasContent = !!layout && hasLayoutPortraits(layout.root);

  // From two sections with people on: the bar then carries the toggle, otherwise it stays in the toolbar.
  // Teasers stand in a row, so they alone never get a bar.
  // In the list, sections that are one row each lose their heading and so their entry.
  const isList = parseRoleView(searchParams) === "list";
  const barSections = useMemo(() => {
    if (!layout) {
      return [];
    }
    return isList ? getListHeadingSections(layout.sections) : layout.sections;
  }, [layout, isList]);
  const hasJumpBar =
    barSections.filter((section) => section.kind !== "teaser").length >= 2;

  // Pages without a jump bar keep the cards/list switch in a toolbar that sticks like the bar does.
  const hasToolbar = hasContent && !hasJumpBar;

  // Without a bar the switch stands in the line of the season buttons, at its right end, when it fits there.
  const rootRef = useRef<HTMLDivElement>(null);
  const isToggleInline = useToggleBesideSeasons(
    rootRef,
    hasToolbar && isSeasonSelectable,
    [seasons, currentSeasonId, isLoading && !currentRole]
  );

  // The buttons above the view are the choice at rest; the menu takes over in the bar or toolbar once it sticks.
  const seasonMenu = isSeasonSelectable ? (
    <ProjectRoleSeasonMenu
      seasons={seasons}
      currentSeasonId={currentSeasonId}
    />
  ) : null;

  // const handleSeasonChange = (
  //   _event: React.SyntheticEvent,
  //   newValue: number
  // ) => {
  //   setSelectedSeasonId(newValue);
  // };

  useRoleViewScroll(parseRoleView(searchParams));
  useScrollToRoleStart(!(isLoading && !currentRole));

  // Without data for this role the logo stands in for the page; with data (stored from an earlier visit) the page
  // shows at once and only a thin bar tells that it is refreshed.
  if (isLoading && !currentRole) {
    return <LogoLoader />;
  }

  // TODO: Seasons zusammenfassen, wenn sie gleich sind

  return (
    <Box
      className={[
        "project-role",
        hasJumpBar ? "has-jumpbar" : "",
        hasToolbar ? "has-toolbar" : "",
        isToggleInline ? "toggle-inline" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      data-testid="project-role"
      ref={rootRef}
      sx={projectRoleStyles}
    >
      <LoadingOverlay visible={isLoading} onlyProgress />

      {isSeasonSelectable && (
        <ProjectRoleSeasonSwitch
          seasons={seasons}
          currentSeasonId={currentSeasonId}
        />
      )}

      {hasToolbar && <ProjectRoleToolbar actions={seasonMenu} />}

      {layout && hasJumpBar && (
        <ProjectRoleJumpBar sections={barSections} actions={seasonMenu} />
      )}

      {layout && <RoleLayoutNodeView node={layout.root} />}
    </Box>
  );
};
