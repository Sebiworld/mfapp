import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, renderHook, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import {
  AxiosAdapter,
  AxiosError,
  AxiosHeaders,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";
import { THEME_ID, ThemeProvider } from "@mui/material/styles";
import { axiosInstance } from "@api/axios/axios";
import { useInitializeApp } from "@api/hooks/useInitialization";
import { clearNextPerformancesPrefetch } from "@api/prefetch/nextPerformancesPrefetch";
import { useGlobalStore } from "@src/store/global.store";
import { PageDtoVariant } from "@models/page/page-dto-variant.model";
import { mfTheme } from "@styles/theme/mfTheme";
import { Page } from "@pages/page/Page";
import { Layout } from "../Layout";
import { AuthGate } from "../AuthGate";
import "@utils/i18n/i18n";

vi.mock("react-toastify", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
  ToastContainer: () => null,
  Slide: () => null,
  cssTransition: () => () => null,
}));
vi.mock("../header/Header", () => ({ Header: () => null }));
vi.mock("../footer/Footer", () => ({ Footer: () => null }));

const MARKER = "zz-marker-stored-page";
const GUEST = { id: "40", name: "guest", hash: "hash-guest" };

/**
 * Builds the response (or the error axios would throw for it) for a request config.
 * @param config Request config.
 * @param status HTTP status.
 * @param data Response body.
 * @returns The response for 2xx; throws an `AxiosError` otherwise.
 */
const respond = (
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown
): AxiosResponse => {
  const response: AxiosResponse = {
    status,
    statusText: "",
    data: JSON.stringify(data),
    headers: {},
    config,
  };

  if (status >= 400) {
    throw new AxiosError(
      `Request failed with status code ${status}`,
      AxiosError.ERR_BAD_REQUEST,
      config,
      {},
      response
    );
  }

  return response;
};

/** While set, every request fails without a response, as when the device is offline. */
let isOffline = false;

/** Fake backend that no longer accepts the stored tokens; everything else is answered as for a guest. */
const adapter: AxiosAdapter = async (config) => {
  const method = (config.method ?? "get").toUpperCase();
  const url = config.url ?? "";
  const authorization = AxiosHeaders.from(config.headers).get(
    "Authorization"
  ) as string | undefined;

  // Lets the stored copy stand for a while, as a slow network does.
  await new Promise((resolve) => setTimeout(resolve, 10));

  if (isOffline) {
    throw new AxiosError("Network Error", AxiosError.ERR_NETWORK, config);
  }

  if (url === "/auth/access") {
    return respond(config, 400, { errorcode: "invalid_token" });
  }

  if (authorization) {
    return respond(config, 400, { errorcode: "access_token_invalid" });
  }

  if (url === "/auth" && method === "GET") {
    return respond(config, 200, { ...GUEST, isLoggedIn: false });
  }

  switch (url) {
    case "/configuration":
      return respond(config, 200, { maintenance_mode: false });
    case "/menues":
      return respond(config, 200, { main_navigation: [] });
    case "/projects":
      return respond(config, 200, { projects: {}, hash: "guest" });
    case "/tpage/intern/":
      return respond(config, 200, {
        id: 100,
        name: "intern",
        locked: false,
        template: { name: "basic_page" },
        title: "Bitte anmelden",
      });
    default:
      return respond(config, 404, {});
  }
};

/** Renders the app shell behind the gate, with the app start running like in `App`. */
const renderApp = (): void => {
  renderHook(() => useInitializeApp());

  const router = createMemoryRouter(
    [
      {
        path: "/",
        element: (
          <AuthGate>
            <Layout />
          </AuthGate>
        ),
        children: [{ path: "*", element: <Page /> }],
      },
    ],
    { initialEntries: ["/intern/"] }
  );

  render(
    <ThemeProvider theme={{ [THEME_ID]: mfTheme }}>
      <RouterProvider router={router} />
    </ThemeProvider>
  );
};

/**
 * Stores a copy of the page with the marker title, as a previous visit left it.
 * @param withLogin `true` also stores tokens and a user the backend no longer accepts.
 */
const storePreviousVisit = (withLogin: boolean): void => {
  useGlobalStore.setState((state) => {
    state.pages["/intern/"] = {
      id: 100,
      name: "intern",
      locked: false,
      template: { name: "basic_page" },
      title: MARKER,
    } as unknown as PageDtoVariant; // only the fields the page reads

    if (withLogin) {
      state.accessToken = "access-old";
      state.refreshToken = "refresh-old";
      state.user = { id: "7", name: "member-a", isLoggedIn: true };
    }

    return state;
  });
};

describe("AuthGate: start with a stored login", () => {
  const originalAdapter = axiosInstance.defaults.adapter;
  let observer: MutationObserver | undefined;
  let markerSeen = false;

  beforeEach(() => {
    isOffline = false;
    axiosInstance.defaults.adapter = adapter;
    clearNextPerformancesPrefetch();
    markerSeen = false;
    useGlobalStore.setState((state) => {
      state.accessToken = undefined;
      state.refreshToken = undefined;
      state.user = undefined;
      state.pages = {};
      state.intializedParts = {
        auth: false,
        configuration: false,
        pages: false,
        projects: false,
        projectRoles: false,
        app: false,
      };
      return state;
    });
    observer = new MutationObserver(() => {
      markerSeen ||= (document.body.textContent ?? "").includes(MARKER);
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  });

  afterEach(() => {
    observer?.disconnect();
    axiosInstance.defaults.adapter = originalAdapter;
  });

  it("never shows the stored page before the stored login has been checked", async () => {
    storePreviousVisit(true);

    renderApp();
    markerSeen ||= (document.body.textContent ?? "").includes(MARKER);

    await screen.findByText("Bitte anmelden", undefined, { timeout: 3000 });
    await vi.waitFor(() =>
      expect(useGlobalStore.getState().intializedParts.app).toBe(true)
    );

    expect(markerSeen).toBe(false);
    expect(useGlobalStore.getState().accessToken).toBeUndefined();
    expect(localStorage.getItem("mfStore") ?? "").not.toContain(MARKER);
  });

  it("keeps the stored login hidden and stored while the backend cannot be reached, and lets the user retry", async () => {
    storePreviousVisit(true);
    isOffline = true;

    renderApp();
    markerSeen ||= (document.body.textContent ?? "").includes(MARKER);

    const retry = await screen.findByRole(
      "button",
      { name: "Erneut versuchen" },
      { timeout: 5000 }
    );
    expect(screen.getByText("Keine Verbindung")).toBeInTheDocument();
    expect(markerSeen).toBe(false);
    expect(useGlobalStore.getState().refreshToken).toBe("refresh-old");
    expect(localStorage.getItem("mfStore") ?? "").toContain(MARKER);

    // Back online: the backend rejects the old tokens, so the page is loaded afresh as guest.
    isOffline = false;
    await act(async () => {
      retry.click();
    });

    await screen.findByText("Bitte anmelden", undefined, { timeout: 3000 });
    expect(markerSeen).toBe(false);
  });

  it("checks the stored login again by itself once the browser is back online, and listens only meanwhile", async () => {
    const addListener = vi.spyOn(window, "addEventListener");
    const removeListener = vi.spyOn(window, "removeEventListener");
    storePreviousVisit(true);
    isOffline = true;

    renderApp();
    markerSeen ||= (document.body.textContent ?? "").includes(MARKER);

    await screen.findByText("Keine Verbindung", undefined, { timeout: 3000 });
    const onlineListeners = addListener.mock.calls.filter(
      ([type]) => type === "online"
    );
    expect(onlineListeners).toHaveLength(1);

    isOffline = false;
    await act(async () => {
      window.dispatchEvent(new Event("online"));
    });

    await screen.findByText("Bitte anmelden", undefined, { timeout: 3000 });
    expect(screen.queryByText("Keine Verbindung")).toBeNull();
    expect(markerSeen).toBe(false);
    expect(
      removeListener.mock.calls.some(
        ([type, listener]) =>
          type === "online" && listener === onlineListeners[0][1]
      )
    ).toBe(true);
  }, 10000);

  it("shows a guest's stored page at once, before any answer", () => {
    storePreviousVisit(false);

    renderApp();

    expect(screen.getByText(MARKER)).toBeInTheDocument();
  });
});
