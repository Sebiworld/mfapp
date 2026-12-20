import { ReactNode, useEffect } from "react";
import { useGlobalStore } from "@src/store/global.store";
import {
  selectIsAwaitingStoredLogin,
  selectIsStoredLoginUnreachable,
} from "@src/store/auth/auth.selectors";
import { registerContentPending } from "@core/splashScreen/splashSignal";
import { StoredLoginUnreachable } from "./StoredLoginUnreachable";

interface AuthGateProps {
  children: ReactNode;
}

/**
 * Renders the app shell only once a stored login has been checked. Stored data of an account whose session has
 * ended must never reach the page, not even for the moment until the backend rejects the old tokens. A guest
 * starts at once with the stored copies.
 * While it waits it holds the splash screen, so the splash does not leave between the check and the first content.
 * When the backend cannot be reached, a notice with a retry takes the shell's place and the splash goes.
 * @param props.children The app shell.
 * @returns The children, the notice, or nothing while the stored login is being checked.
 */
export const AuthGate = ({ children }: AuthGateProps): ReactNode => {
  const isAwaitingStoredLogin = useGlobalStore(selectIsAwaitingStoredLogin);
  const isUnreachable = useGlobalStore(selectIsStoredLoginUnreachable);
  const isChecking = isAwaitingStoredLogin && !isUnreachable;

  useEffect(() => {
    if (!isChecking) {
      return;
    }

    return registerContentPending();
  }, [isChecking]);

  if (isUnreachable) {
    return <StoredLoginUnreachable />;
  }

  return isAwaitingStoredLogin ? null : children;
};
