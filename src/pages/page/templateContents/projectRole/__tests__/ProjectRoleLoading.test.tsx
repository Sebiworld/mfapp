import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { THEME_ID, ThemeProvider } from "@mui/material/styles";
import { mfTheme } from "@styles/theme/mfTheme";
import "@utils/i18n/i18n";
import { ProjectRole } from "../ProjectRole";
import { ProjectRoleDto } from "@models/project-role/project-role-dto.model";
import { projectRolesStoreActions } from "@src/store/projectRoles/projectRoles.actions";

const { loadMock } = vi.hoisted(() => ({ loadMock: vi.fn() }));

vi.mock("@api/hooks/useProjectRolesApi", () => ({
  useProjectRolesApi: () => ({ loadProjectRoles: loadMock }),
}));

const role = (id: number) =>
  ({
    id,
    name: `role-${id}`,
    url: `/projekte/annie/rollen/${id}/`,
    title: `Role ${id}`,
    participants: [],
    child_ids: [],
  }) as unknown as ProjectRoleDto;

const renderRole = (id: number) => {
  const router = createMemoryRouter(
    [{ path: "*", element: <ProjectRole id={id} /> }],
    { initialEntries: ["/projekte/annie/rollen/x/"] }
  );

  return render(
    <ThemeProvider theme={{ [THEME_ID]: mfTheme }} noSsr defaultMode="light">
      <RouterProvider router={router} />
    </ThemeProvider>
  );
};

describe("ProjectRole while loading", () => {
  let finishLoad: () => void;

  beforeEach(() => {
    projectRolesStoreActions.resetSlice();
    loadMock.mockReset();
    loadMock.mockImplementation(
      () =>
        new Promise<true>((resolve) => {
          finishLoad = () => resolve(true);
        })
    );
  });

  it("shows the logo loader and no page while nothing is stored", async () => {
    renderRole(1);

    expect(await screen.findByTestId("logo-loader")).toBeInTheDocument();
    expect(screen.queryByTestId("project-role")).toBeNull();

    await act(async () => finishLoad());

    expect(screen.queryByTestId("logo-loader")).toBeNull();
    expect(screen.getByTestId("project-role")).toBeInTheDocument();
  });

  it("shows the stored page at once with a thin bar while it refreshes", async () => {
    projectRolesStoreActions.setProjectRoles(0, {
      roles: { 1: role(1) },
      casts: {},
      portraits: {},
    } as never);

    renderRole(1);

    expect(screen.getByTestId("project-role")).toBeInTheDocument();
    expect(screen.queryByTestId("logo-loader")).toBeNull();
    expect(screen.getByTestId("loading-overlay")).toBeInTheDocument();
    expect(
      screen.queryByTestId("loading-overlay")?.querySelector(".content-box")
    ).toBeNull();

    await act(async () => finishLoad());

    expect(screen.queryByTestId("loading-overlay")).toBeNull();
    expect(screen.getByTestId("project-role")).toBeInTheDocument();
  });
});
