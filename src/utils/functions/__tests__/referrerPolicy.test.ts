import { describe, expect, it } from "vitest";
import indexHtml from "../../../../index.html?raw";

describe("index.html: referrer policy", () => {
  // The tracker reports document.referrer on the first page view; a page opened from a page of this site must not
  // learn that page's path (it may belong to a project that is not public yet).
  it("lets pages of this site see only the origin of the page they were opened from", () => {
    expect(indexHtml).toMatch(
      /<meta\s+name="referrer"\s+content="strict-origin"\s*\/?>/
    );
  });
});
