import { expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider, RouteObject } from "react-router";
import { THEME_ID, ThemeProvider } from "@mui/material/styles";
import { AxiosError, AxiosResponse } from "axios";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import "dayjs/locale/de";
import { mfTheme } from "@styles/theme/mfTheme";
import "@utils/i18n/i18n";
import { useGlobalStore } from "@src/store/global.store";

export const reload = vi.fn();
const originalLocation = window.location;

/** Replaces `window.location` so that a reload of the page can be observed. */
export const mockReload = (): void => {
  reload.mockClear();
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { ...originalLocation, reload },
  });
};

/** Puts the original `window.location` back. */
export const restoreLocation = (): void => {
  Object.defineProperty(window, "location", {
    configurable: true,
    value: originalLocation,
  });
};

/**
 * Stores the state of a visitor whose configuration has been loaded.
 * @param isRegistrationActive Registration switch of the configuration.
 */
export const storeGuest = (isRegistrationActive = true): void => {
  useGlobalStore.setState((state) => {
    state.accessToken = undefined;
    state.refreshToken = undefined;
    state.user = undefined;
    state.intializedParts = { configuration: true, auth: true };
    state.configurationParams = {
      activate_login: true,
      activate_registration: isRegistrationActive,
    };
    return state;
  });
};

/**
 * Builds a response the app reads only `status` and `data` of.
 * @param data Response body.
 * @param status HTTP status.
 * @returns The response.
 */
export const answer = (data: unknown, status = 200): AxiosResponse =>
  ({ status, data }) as AxiosResponse; // only the fields the app reads

/**
 * Builds the error axios throws for an error answer of the API.
 * @param status HTTP status.
 * @param data Response body.
 * @returns The error.
 */
export const apiError = (status: number, data: unknown): AxiosError =>
  new AxiosError("Request failed", "ERR_BAD_REQUEST", undefined, undefined, {
    status,
    data,
  } as AxiosResponse); // only the fields the app reads

/**
 * Renders routes in a memory router with the app theme and the date adapter of the app.
 * @param routes Routes to render.
 * @param path Path to open.
 * @param state Router state of that entry.
 * @returns The router, to read the current location.
 */
export const renderRoutes = (
  routes: RouteObject[],
  path: string,
  state?: unknown
): ReturnType<typeof createMemoryRouter> => {
  const [pathname, search = ""] = path.split("?");
  const router = createMemoryRouter(routes, {
    initialEntries: [{ pathname, search: search && `?${search}`, state }],
  });

  render(
    <ThemeProvider theme={{ [THEME_ID]: mfTheme }} noSsr defaultMode="light">
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="de">
        <RouterProvider router={router} />
      </LocalizationProvider>
    </ThemeProvider>
  );

  return router;
};

/**
 * Types a value into the field with a label.
 * @param label Label of the field, matched from its start.
 * @param value Text to enter.
 */
export const fill = (label: string, value: string): void => {
  fireEvent.change(
    screen.getByLabelText(new RegExp(`^${label}`), { selector: "input" }),
    { target: { value } }
  );
};

/**
 * Presses the button with a name.
 * @param name Accessible name.
 */
export const press = (name: string): void => {
  fireEvent.click(screen.getByRole("button", { name }));
};

/**
 * Checks that the button of a password field shows the input and hides it again.
 * @param label Label of the field, matched from its start.
 */
export const expectPasswordToggle = (label: string): void => {
  const input = screen.getByLabelText(new RegExp(`^${label}`), {
    selector: "input",
  });
  expect(input).toHaveAttribute("type", "password");

  press("Passwort anzeigen");
  expect(input).toHaveAttribute("type", "text");

  press("Passwort verbergen");
  expect(input).toHaveAttribute("type", "password");
};
