import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { THEME_ID, ThemeProvider } from "@mui/material/styles";
import { mfTheme } from "@styles/theme/mfTheme";
import { i18n } from "@utils/i18n/i18n";
import { ImageDto } from "@models/image-dto.model";
import { AlertDto } from "@models/utility-types/alert-dto.model";
import { AlertItem } from "../AlertItem";

// Cast: only the fields read by the picture are set.
const logo = {
  id: 1,
  basename: "logo.jpg",
  width: 600,
  height: 600,
  description: "Logo description",
} as unknown as ImageDto;

const renderAlert = (alert: AlertDto) =>
  render(
    <ThemeProvider theme={{ [THEME_ID]: mfTheme }} noSsr defaultMode="light">
      <MemoryRouter>
        <AlertItem alert={alert} />
      </MemoryRouter>
    </ThemeProvider>
  );

describe("AlertItem", () => {
  it("shows the project logo as a decorative image and the project title as eyebrow", () => {
    const { container } = renderAlert({
      id: 1,
      title: "Book now",
      project: {
        id: 10,
        title: "Annie",
        logo_square: logo,
        theme_vars: [{ name: "main", value: "#cc272a" }],
      },
    });

    const img = container.querySelector(".alert-media img");

    expect(img).not.toBeNull();
    expect(img).toHaveAttribute("alt", "");
    expect(container.querySelector(".alert-eyebrow")).toHaveTextContent(
      "Annie"
    );
    expect(
      (
        container.querySelector(".alert-card") as HTMLElement
      ).style.getPropertyValue("--mf-palette-projectPrimary-main")
    ).toBe("#cc272a");
  });

  it("renders neither media nor eyebrow without project and icon", () => {
    const { container } = renderAlert({ id: 1, title: "Hello" });

    expect(container.querySelector(".alert-media")).toBeNull();
    expect(container.querySelector(".alert-eyebrow")).toBeNull();
  });

  it("shows an outline icon tile for an alert icon", () => {
    const { container } = renderAlert({ id: 1, title: "Hello", icon: "star" });

    const tile = container.querySelector(".alert-tile");

    expect(tile).not.toBeNull();
    expect(tile?.querySelector("ion-icon")).not.toBeNull();
  });

  it("offers the close button only for closable alerts and hides the card on click", () => {
    const closeName = i18n.t("general.actions.close");
    const { unmount } = renderAlert({ id: 1, title: "Hello" });

    expect(screen.queryByRole("button", { name: closeName })).toBeNull();
    unmount();

    const view = renderAlert({ id: 1, title: "Hello", closable: true });

    fireEvent.click(screen.getByRole("button", { name: closeName }));
    expect(view.container.querySelector(".alert-card")).toBeNull();
  });

  it("puts a hidden severity label before the title of a warning", () => {
    const { container } = renderAlert({
      id: 1,
      title: "Careful",
      severity: "warning",
    });

    const title = container.querySelector(".alert-title") as HTMLElement;

    expect(title.textContent).toBe("Warnung: Careful");
    expect(title.firstElementChild).toHaveTextContent("Warnung:");
  });

  it("puts the hidden severity label before the text of an error without title", () => {
    const { container } = renderAlert({
      id: 1,
      text: "<p>Something went wrong</p>",
      severity: "error",
    });

    const body = container.querySelector(".alert-body") as HTMLElement;

    expect(container.querySelector(".alert-title")).toBeNull();
    expect(body.firstElementChild).toHaveClass("alert-severity-label");
    expect(body.firstElementChild).toHaveTextContent("Fehler:");
    expect(body.textContent).toBe("Fehler: Something went wrong");
  });

  it("adds no severity label to an info alert", () => {
    const { container } = renderAlert({
      id: 1,
      title: "Fine",
      severity: "info",
    });

    expect(container.querySelector(".alert-title")?.textContent).toBe("Fine");
  });

  it("sets no alert role, as the content is there on load", () => {
    const { container } = renderAlert({
      id: 1,
      title: "Careful",
      severity: "error",
    });

    expect(container.querySelector("[role=alert]")).toBeNull();
  });

  it("renders the text HTML including links", () => {
    renderAlert({
      id: 1,
      text: '<p>Info</p><p><a class="btn btn-primary" href="/x/">Tickets</a></p>',
    });

    expect(screen.getByRole("link", { name: "Tickets" })).toHaveAttribute(
      "href",
      "/x/"
    );
  });

  it("renders legacy stored data without error", () => {
    // Cast: shape of an alert stored before the redesign.
    const legacy = {
      id: 1,
      title: "Old",
      type: "bg",
      classes: "width-600",
      icon: "some-removed-icon",
      color: "bg",
      severity: "info",
    } as unknown as AlertDto;

    const { container } = renderAlert(legacy);

    expect(container.querySelector(".alert-card")).not.toBeNull();
    expect(container.querySelector(".alert-title")).toHaveTextContent("Old");
    // An icon name that no longer exists shows no tile instead of an empty or substitute one.
    expect(container.querySelector(".alert-media")).toBeNull();
  });
});
