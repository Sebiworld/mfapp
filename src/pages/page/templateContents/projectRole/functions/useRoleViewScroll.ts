import { useLayoutEffect } from "react";
import { RoleView } from "./roleView";
import { scrollAfterSwitch } from "./roleStartScroll";

/**
 * Applies the scroll position wanted by the cards/list switch once the other view is in the page. Lives in the page
 * (which stays mounted), because the switch itself is replaced when bar and toolbar change places.
 * @param view Current view.
 */
export const useRoleViewScroll = (view: RoleView): void => {
  useLayoutEffect(() => {
    scrollAfterSwitch();
  }, [view]);
};
