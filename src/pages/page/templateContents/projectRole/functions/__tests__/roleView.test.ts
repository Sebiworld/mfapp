import { describe, expect, it } from "vitest";
import { withViewParam } from "../roleView";

const LIST = new URLSearchParams("ansicht=liste");

describe("withViewParam", () => {
  it("adds the list view to a role link of the same project", () => {
    expect(
      withViewParam(
        "/projekte/annie/rollen/backstage/",
        "/projekte/annie/rollen/",
        LIST
      )
    ).toBe("/projekte/annie/rollen/backstage/?ansicht=liste");
  });

  it("adds the list view when the current address has no trailing slash", () => {
    expect(
      withViewParam(
        "/projekte/annie/rollen/backstage/",
        "/projekte/annie/rollen",
        LIST
      )
    ).toBe("/projekte/annie/rollen/backstage/?ansicht=liste");
  });

  it("adds the list view to a link to the roles page without trailing slash", () => {
    expect(
      withViewParam("/projekte/annie/rollen", "/projekte/annie/rollen/x/", LIST)
    ).toBe("/projekte/annie/rollen?ansicht=liste");
  });

  it("leaves links to other projects and other pages alone", () => {
    expect(
      withViewParam(
        "/projekte/andere/rollen/team/",
        "/projekte/annie/rollen",
        LIST
      )
    ).toBe("/projekte/andere/rollen/team/");
    expect(
      withViewParam(
        "/projekte/annie/rollenspiel/",
        "/projekte/annie/rollen",
        LIST
      )
    ).toBe("/projekte/annie/rollenspiel/");
  });

  it("changes nothing in the card view", () => {
    expect(
      withViewParam(
        "/projekte/annie/rollen/backstage/",
        "/projekte/annie/rollen/",
        new URLSearchParams()
      )
    ).toBe("/projekte/annie/rollen/backstage/");
  });
});
