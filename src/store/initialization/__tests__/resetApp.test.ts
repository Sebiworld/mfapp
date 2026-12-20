import { describe, expect, it } from "vitest";
import { useGlobalStore } from "../../global.store";
import { initializationStoreActions } from "../initialization.actions";
import { PageDtoVariant } from "@models/page/page-dto-variant.model";

describe("resetApp", () => {
  it("never leaves a moment with stored data but without the login", () => {
    useGlobalStore.setState((state) => {
      state.accessToken = "access-a";
      state.refreshToken = "refresh-a";
      state.user = { id: "7", name: "member-a", isLoggedIn: true };
      state.pages = {
        "/intern/": {
          id: 1,
          title: "intern",
          template: { name: "basic_page" },
        } as unknown as PageDtoVariant, // only the fields the test reads
      };
      return state;
    });

    // A view gated on the stored login opens as soon as the login is gone; it must find the data gone already.
    const dataWithoutLogin: string[] = [];
    const unsubscribe = useGlobalStore.subscribe((state) => {
      if (!state.accessToken && Object.keys(state.pages).length > 0) {
        dataWithoutLogin.push(Object.keys(state.pages).join(","));
      }
    });

    initializationStoreActions.resetApp();
    unsubscribe();

    expect(dataWithoutLogin).toEqual([]);
    expect(useGlobalStore.getState().accessToken).toBeUndefined();
  });
});
