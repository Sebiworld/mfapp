import { beforeEach, describe, expect, it } from "vitest";
import { useGlobalStore } from "../global.store";
import {
  getOwnTabSession,
  PERSISTED_STORE_KEY,
} from "../tabSession/tabSession";

/** A state as version 2 of the app has written it for a signed-in visitor. */
const version2State = () => ({
  nickname: "Anni",
  didReceiveWelcomeMessage: true,
  areCookiesAllowed: true,
  refreshToken: "refresh-1",
  accessToken: "access-1",
  user: {
    id: "8",
    name: "anna.muster",
    first_name: "Anna",
    hash: "stored-hash",
    isLoggedIn: true,
    roles: [],
  },
  pageUnlocks: {},
  pages: {},
  sessionVersion: 0,
  tabSession: getOwnTabSession(),
});

describe("persisted store: version 2 to 3", () => {
  beforeEach(() => {
    // As at the start of the app: the stored state is merged into a fresh store.
    useGlobalStore.setState(useGlobalStore.getInitialState(), true);
  });

  it("keeps the login and drops nickname and welcome flag", async () => {
    localStorage.setItem(
      PERSISTED_STORE_KEY,
      JSON.stringify({ state: version2State(), version: 2 })
    );

    await useGlobalStore.persist.rehydrate();

    const state = useGlobalStore.getState() as unknown as Record<
      string,
      unknown
    >; // also reads keys the store no longer has
    expect(state.accessToken).toBe("access-1");
    expect(state.refreshToken).toBe("refresh-1");
    expect(state.areCookiesAllowed).toBe(true);
    expect(state.user).toEqual({
      id: "8",
      name: "anna.muster",
      first_name: "Anna",
      isLoggedIn: true,
      roles: [],
      email: "",
      account_managed_in_admin: false,
    });
    expect(state).not.toHaveProperty("nickname");
    expect(state).not.toHaveProperty("didReceiveWelcomeMessage");

    const stored = JSON.parse(
      localStorage.getItem(PERSISTED_STORE_KEY) ?? "{}"
    );
    expect(stored.version).toBe(3);
    expect(stored.state).not.toHaveProperty("nickname");
    expect(stored.state).not.toHaveProperty("didReceiveWelcomeMessage");
  });

  it("drops nickname and welcome flag of a guest, who stays without a user", async () => {
    localStorage.setItem(
      PERSISTED_STORE_KEY,
      JSON.stringify({
        state: {
          tabSession: getOwnTabSession(),
          nickname: "Anni",
          didReceiveWelcomeMessage: true,
        },
        version: 2,
      })
    );

    await useGlobalStore.persist.rehydrate();

    const state = useGlobalStore.getState();
    expect(state.user).toBeUndefined();
    expect(state).not.toHaveProperty("nickname");
    expect(state).not.toHaveProperty("didReceiveWelcomeMessage");
  });
});
