import { parseJson } from "@utils/functions/parseJson";
import { sleep } from "@utils/functions/sleep";

/** Name of the Web Lock all tabs of the browser renew the tokens under. */
const RENEWAL_LOCK_NAME = "mf-token-renewal";
/** localStorage key of the lease that replaces the Web Lock where the browser has none. */
export const RENEWAL_LEASE_KEY = "mfTokenRenewal";

/** Longest wait for another tab's renewal; a tab that hangs must not block the others for good. */
const MAX_WAIT_MS = 30_000;
/** Validity of a lease; ends a lease whose tab was closed while it renewed. */
const LEASE_MS = 15_000;
/** Interval in which a waiting tab looks at the lease again. */
const LEASE_POLL_MS = 100;
/** Time other tabs get to see a new lease before it counts: two tabs may write one at the same moment. */
const LEASE_SETTLE_MS = 50;

/** Thrown when another tab's renewal did not end in time. */
export class RenewalLockTimeoutError extends Error {
  constructor() {
    super("Another tab is still renewing the access.");
    this.name = "RenewalLockTimeoutError";
  }
}

/** Lease of a tab that renews; `until` ends it should the tab go away while it holds it. */
interface RenewalLease {
  owner: string;
  until: number;
}

/**
 * Returns the Web Locks of the browser. They are missing in older browsers and outside secure contexts.
 * @returns The lock manager, or `null` without one.
 */
const getLockManager = (): LockManager | null =>
  typeof navigator !== "undefined" &&
  "locks" in navigator &&
  typeof navigator.locks?.request === "function"
    ? navigator.locks
    : null;

/**
 * Runs a task under the Web Lock; gives up when the lock is not granted in time.
 * @param locks Lock manager of the browser.
 * @param task Task to run.
 * @returns The task's result.
 * @throws RenewalLockTimeoutError when the lock was not granted within `MAX_WAIT_MS`.
 */
const runWithWebLock = async <T>(
  locks: LockManager,
  task: () => Promise<T>
): Promise<T> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MAX_WAIT_MS);

  try {
    return await locks.request(
      RENEWAL_LOCK_NAME,
      { signal: controller.signal },
      async () => {
        clearTimeout(timer);
        return task();
      }
    );
  } catch (error) {
    if (controller.signal.aborted) {
      throw new RenewalLockTimeoutError();
    }

    throw error;
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Reads the lease.
 * @returns The lease, `null` when there is none, or `undefined` when the storage cannot be used.
 */
const readLease = (): RenewalLease | null | undefined => {
  let raw: string | null;

  try {
    raw = localStorage.getItem(RENEWAL_LEASE_KEY);
  } catch {
    return undefined;
  }

  const value = parseJson(raw) as Partial<RenewalLease> | undefined;

  return typeof value?.owner === "string" && typeof value.until === "number"
    ? { owner: value.owner, until: value.until }
    : null;
};

/**
 * Writes the lease.
 * @param lease The lease, or `null` to remove it.
 * @returns `false` when the storage cannot be used.
 */
const writeLease = (lease: RenewalLease | null): boolean => {
  try {
    if (lease) {
      localStorage.setItem(RENEWAL_LEASE_KEY, JSON.stringify(lease));
    } else {
      localStorage.removeItem(RENEWAL_LEASE_KEY);
    }

    return true;
  } catch {
    return false;
  }
};

/**
 * Runs a task under a lease in the localStorage, for browsers without Web Locks. Unlike a lock it is not atomic: two
 * tabs that take it at the very same moment may both run. Without usable storage the tab shares no tokens with other
 * tabs and runs at once.
 * @param task Task to run.
 * @returns The task's result.
 * @throws RenewalLockTimeoutError when the lease stayed taken for longer than `MAX_WAIT_MS`.
 */
const runWithStorageLease = async <T>(task: () => Promise<T>): Promise<T> => {
  const owner = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  // Monotonic, so a change of the system clock does not stretch the wait; the lease itself needs the wall clock,
  // which all tabs share.
  const deadline = performance.now() + MAX_WAIT_MS;

  for (;;) {
    const lease = readLease();

    if (lease === undefined) {
      return task();
    }

    if (!lease || lease.until <= Date.now()) {
      if (!writeLease({ owner, until: Date.now() + LEASE_MS })) {
        return task();
      }

      await sleep(LEASE_SETTLE_MS);

      if (readLease()?.owner === owner) {
        break;
      }
    }

    if (performance.now() >= deadline) {
      throw new RenewalLockTimeoutError();
    }

    await sleep(LEASE_POLL_MS);
  }

  try {
    return await task();
  } finally {
    if (readLease()?.owner === owner) {
      writeLease(null);
    }
  }
};

/**
 * Runs a token renewal so that only one tab of the browser renews at a time; the others wait and then find the
 * renewed tokens. Uses the Web Locks of the browser, or a lease in the localStorage where they are missing.
 * @param task Renewal to run.
 * @returns The task's result.
 * @throws RenewalLockTimeoutError when another tab's renewal did not end in time.
 */
export const runRenewalExclusively = <T>(
  task: () => Promise<T>
): Promise<T> => {
  const locks = getLockManager();

  return locks ? runWithWebLock(locks, task) : runWithStorageLease(task);
};
