import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { THEME_ID, ThemeProvider } from "@mui/material/styles";
import { mfTheme } from "@styles/theme/mfTheme";
import { ProjectGeneralDataBlock } from "@models/project-dto.model";
import { SidebarBoxGeneral } from "../SidebarBoxGeneral";

const data = [
  { id: 1, depth: 0, label: "Premiere" },
  { id: 2, depth: 0, label: "Mehr als 130 Mitwirkende!", link: "/rollen/" },
  { id: 3, depth: 1, label: "Cast", link: "/rollen/cast/" },
  { id: 4, label: "Infos zum Stück", link: "/info/" },
] as unknown as ProjectGeneralDataBlock[];

describe("SidebarBoxGeneral", () => {
  const renderBox = () =>
    render(
      <ThemeProvider theme={{ [THEME_ID]: mfTheme }} noSsr defaultMode="light">
        <MemoryRouter>
          <SidebarBoxGeneral data={data} />
        </MemoryRouter>
      </ThemeProvider>
    );

  // jsdom resolves the cascade by order, not by specificity, so the rule is read from the stylesheet and the
  // elements it targets are checked by selector; the position itself is measured in the browser.
  it("pulls the button of a linked entry out by its side padding on every level, also without one, so icon and text start like those of an unlinked one", () => {
    renderBox();

    const css = [...document.querySelectorAll("style")]
      .map((style) => style.textContent)
      .join("");
    const rule = css.match(/([^{}]*li>a)\{[^{}]*margin-left:-16px;[^{}]*\}/);
    expect(rule).not.toBeNull();

    const targets = rule![1]
      .split(",")
      .map((part) => part.replace(/^.*?(\.css-[\w-]+)/, "$1"))
      .flatMap((selector) => [...document.querySelectorAll(selector)])
      .map((el) => el.textContent);
    expect(targets).toEqual([
      "Mehr als 130 Mitwirkende!",
      "Cast",
      "Infos zum Stück",
    ]);
  });
});
