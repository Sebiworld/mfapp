import { isValidObject } from "@utils/functions/isValidObject";
import { GlobalStore } from "../global.store";
import { ProjectDetailsDto } from "@models/project-dto.model";
import { themeVarsToCssVars } from "./themeVarsToCssVars";

export const selectProjects = (state: GlobalStore) => state.projects;

export const selectProjectColors = (state: GlobalStore) => {
  const projects = selectProjects(state);

  if (!isValidObject(projects)) {
    return undefined;
  }

  return Object.values(projects).reduce((acc, curr) => {
    if (curr?.color) {
      acc.push(`#${curr.color}`);
    }
    return acc;
  }, [] as string[]);
};

export const selectProject = (id?: number) => (state: GlobalStore) => {
  if (!id) {
    return;
  }

  return selectProjects(state)?.[id];
};

export const selectProjectPageDetails =
  (id?: number) =>
  (state: GlobalStore): ProjectDetailsDto | undefined => {
    if (!id) {
      return;
    }

    const projectDetails = state.projectDetails?.[id];
    if (projectDetails?.id) {
      return projectDetails;
    }

    return selectProject(id)?.(state);
  };

export const selectProjectCssVars =
  (id?: number) =>
  (state: GlobalStore): { [key: string]: string } | undefined => {
    if (!id) {
      return;
    }

    const project = selectProjectPageDetails(id)(state);

    return themeVarsToCssVars(project?.theme_vars);
  };
