import { beforeEach, describe, expect, it } from "vitest";
import { useGlobalStore } from "../global.store";
import { getOwnTabSession } from "../tabSession/tabSession";

const MARKER = "zz-marker-of-another-session";

/**
 * Leaves a persisted store as a browser could hold it.
 * @param extra Fields of the persisted envelope's state besides the data (e.g. the session it was written in).
 * @param version Store version it was written with.
 */
const leaveStoredState = (
  extra: Record<string, unknown>,
  version: number
): void => {
  localStorage.setItem(
    "mfStore",
    JSON.stringify({
      state: {
        accessToken: "access-old",
        refreshToken: "refresh-old",
        user: { id: "7", name: "member-a", isLoggedIn: true },
        pages: {
          "/marker/": {
            id: 999,
            title: MARKER,
            locked: false,
            template: { name: "basic_page" },
          },
        },
        areCookiesAllowed: true,
        didReceiveWelcomeMessage: true,
        pageUnlocks: {
          1: { key: "k1", expires: 9e9, source: "password", signedIn: false },
          2: { key: "k2", expires: 9e9, source: "account", signedIn: true },
        },
        ...extra,
      },
      version,
    })
  );
};

describe("global store: state written in another account session", () => {
  beforeEach(() => {
    // As at the start of the app: the stored state is merged into a fresh store.
    useGlobalStore.setState(useGlobalStore.getInitialState(), true);
  });

  it("keeps a state written in this tab's session", async () => {
    leaveStoredState({ tabSession: getOwnTabSession() }, 2);

    await useGlobalStore.persist.rehydrate();

    const state = useGlobalStore.getState();
    expect(state.accessToken).toBe("access-old");
    expect(JSON.stringify(state.pages)).toContain(MARKER);
  });

  it("drops the account data of a state written in another session and keeps the device settings", async () => {
    leaveStoredState({ tabSession: "session-of-a-tab-that-wrote-late" }, 2);

    await useGlobalStore.persist.rehydrate();

    const state = useGlobalStore.getState();
    expect(state.accessToken).toBeUndefined();
    expect(state.refreshToken).toBeUndefined();
    expect(state.user).toBeUndefined();
    expect(JSON.stringify(state.pages)).not.toContain(MARKER);
    expect(state.areCookiesAllowed).toBe(true);
    expect(state.didReceiveWelcomeMessage).toBe(true);
    expect(Object.keys(state.pageUnlocks)).toEqual(["1"]);
  });

  it("treats a state of an earlier version without session as written in another session", async () => {
    leaveStoredState({}, 1);

    await useGlobalStore.persist.rehydrate();

    const state = useGlobalStore.getState();
    expect(state.accessToken).toBeUndefined();
    expect(JSON.stringify(state.pages)).not.toContain(MARKER);
    expect(state.areCookiesAllowed).toBe(true);
  });

  it("writes the session with every state", () => {
    useGlobalStore.setState({ didReceiveWelcomeMessage: true });

    const stored = JSON.parse(localStorage.getItem("mfStore") ?? "{}");
    expect(stored.state.tabSession).toBe(getOwnTabSession());
    expect(stored.state.tabSession).toBeTruthy();
  });
});
