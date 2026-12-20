import { describe, expect, it } from "vitest";
import { getTrackedLinkType } from "../linkTracking";

const SITE = "www.example.org";

/**
 * Builds a link element.
 * @param href Address of the link.
 * @param attributes Further attributes.
 * @returns The link.
 */
const linkTo = (
  href: string,
  attributes: Record<string, string> = {}
): HTMLAnchorElement => {
  const link = document.createElement("a");
  link.setAttribute("href", href);

  for (const [name, value] of Object.entries(attributes)) {
    link.setAttribute(name, value);
  }

  return link;
};

describe("getTrackedLinkType", () => {
  it("reports a link to another site as outlink", () => {
    expect(
      getTrackedLinkType(linkTo("https://tickets.example.com/"), SITE)
    ).toBe("link");
  });

  it("does not report a link within the site, with or without www", () => {
    expect(
      getTrackedLinkType(linkTo("https://example.org/a/"), SITE)
    ).toBeNull();
    expect(
      getTrackedLinkType(linkTo("https://www.example.org/a/"), SITE)
    ).toBeNull();
  });

  it("reports files as download, also within the site", () => {
    expect(
      getTrackedLinkType(linkTo("https://www.example.org/plan.PDF?v=2"), SITE)
    ).toBe("download");
    expect(
      getTrackedLinkType(
        linkTo("https://api.example.com/file/1", { download: "" }),
        SITE
      )
    ).toBe("download");
    expect(
      getTrackedLinkType(
        linkTo("https://www.example.org/x", { class: "matomo_download" }),
        SITE
      )
    ).toBe("download");
  });

  it("follows the link class before the download rules", () => {
    expect(
      getTrackedLinkType(
        linkTo("https://www.example.org/plan.pdf", { class: "btn piwik_link" }),
        SITE
      )
    ).toBe("link");
  });

  it("skips ignored links and script, mail and phone links", () => {
    expect(
      getTrackedLinkType(
        linkTo("https://api.example.com/file/1?unlock=key", {
          class: "lg-download matomo_ignore",
        }),
        SITE
      )
    ).toBeNull();
    expect(
      getTrackedLinkType(linkTo("mailto:info@example.com"), SITE)
    ).toBeNull();
    expect(getTrackedLinkType(linkTo("tel:+4912345"), SITE)).toBeNull();
    expect(getTrackedLinkType(linkTo("javascript:void(0)"), SITE)).toBeNull();
  });
});
