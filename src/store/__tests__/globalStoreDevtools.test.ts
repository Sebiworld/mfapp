import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

interface DevtoolsExtension {
  connect: ReturnType<typeof vi.fn>;
}

const connection = {
  init: vi.fn(),
  send: vi.fn(),
  subscribe: vi.fn(() => () => undefined),
  unsubscribe: vi.fn(),
};

/**
 * Creates the store module afresh, as a page load does.
 * @returns The fake browser extension the store may connect to.
 */
const loadStore = async (): Promise<DevtoolsExtension> => {
  const extension: DevtoolsExtension = { connect: vi.fn(() => connection) };
  vi.stubGlobal("__REDUX_DEVTOOLS_EXTENSION__", extension);
  vi.resetModules();
  await import("../global.store");

  return extension;
};

describe("global store: Redux DevTools", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("does not connect outside development", async () => {
    vi.stubEnv("DEV", false);
    vi.stubEnv("MODE", "preview");

    const extension = await loadStore();

    expect(extension.connect).not.toHaveBeenCalled();
  });

  it("connects in development", async () => {
    vi.stubEnv("DEV", true);
    vi.stubEnv("MODE", "development");

    const extension = await loadStore();

    expect(extension.connect).toHaveBeenCalled();
  });
});
