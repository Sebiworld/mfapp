import { describe, expect, it } from "vitest";
import { act, render } from "@testing-library/react";
import { useGlobalStore } from "@src/store/global.store";
import { initializationStoreActions } from "@src/store/initialization/initialization.actions";
import { GlobalStylesElement } from "../GlobalStylesElement";

const PROJECT_COLOR = "#a1b2c3";

/** Reads the styles MUI/emotion put into the document head. */
const headStyles = (): string =>
  Array.from(document.head.querySelectorAll("style"))
    .map((style) => style.textContent ?? "")
    .join("\n");

describe("GlobalStylesElement: project colours of a stored login", () => {
  it("applies the stored project colours only once the stored login has been checked", () => {
    useGlobalStore.setState((state) => {
      state.accessToken = "access-old";
      state.globalCss = { "--zz-project-color": PROJECT_COLOR };
      state.intializedParts.auth = false;
      return state;
    });

    render(<GlobalStylesElement />);
    expect(headStyles()).not.toContain(PROJECT_COLOR);

    act(() => {
      initializationStoreActions.setPartInitialized("auth");
    });

    expect(headStyles()).toContain(PROJECT_COLOR);
  });
});
