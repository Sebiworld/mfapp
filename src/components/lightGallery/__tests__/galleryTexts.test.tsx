import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ImageDto } from "@models/image-dto.model";
import { ContentGalleryGrid } from "@components/contentBlocks/variants/contentGallery/galleryTypes/ContentGalleryGrid";
import { getGalleryItemsFromImages } from "../getGalleryItemsFromImages";

vi.mock("@components/lazyPicture/LazyPicture", () => ({
  LazyPicture: () => <span />,
}));

const MARKUP = '<img src=x onerror="window.probe=1">';

/**
 * Builds a gallery image with texts.
 * @param texts Description and caption of the image.
 * @returns The image as the API delivers it.
 */
const image = (texts: { description?: string; caption?: string }): ImageDto =>
  ({
    basename: "probe-1.jpg",
    name: "probe-1.jpg",
    page_id: 4711,
    ext: "jpg",
    width: 1200,
    height: 800,
    modified: 1,
    filesize: 2,
    ...texts,
  }) as ImageDto; // only the fields the gallery reads

/**
 * Builds the lightbox item of one image.
 * @param texts Description and caption of the image.
 * @returns The item.
 */
const item = (texts: { description?: string; caption?: string }) =>
  getGalleryItemsFromImages([image(texts)])![0];

describe("lightbox texts", () => {
  it("shows markup of a caption as text", () => {
    const element = document.createElement("div");
    element.innerHTML = item({ caption: MARKUP }).subHtml!;

    expect(element.children).toHaveLength(0);
    expect(element.textContent).toBe(MARKUP);
  });

  it("resolves entities before masking", () => {
    const output = item({
      caption: "Tom &amp; Jerry &quot;live&quot; &lt;b&gt;",
      description: "Tom &amp; Jerry",
    });
    const element = document.createElement("div");
    element.innerHTML = output.subHtml!;

    expect(element.textContent).toBe('Tom & Jerry "live" <b>');
    expect(element.children).toHaveLength(0);
    expect(output.alt).toBe("Tom & Jerry");
    expect(output.title).toBe("Tom & Jerry");
  });

  it("keeps line break tags of a caption", () => {
    const element = document.createElement("div");
    element.innerHTML = item({ caption: "one<br>two<br />three" }).subHtml!;

    expect(element.querySelectorAll("br")).toHaveLength(2);
    expect(element.textContent).toBe("onetwothree");
  });

  it.each([".lg-toolbar", "#anchor"])(
    "keeps a caption %s from being read as a selector",
    (caption) => {
      const { subHtml } = item({ caption });
      const element = document.createElement("div");
      element.innerHTML = subHtml!;

      expect(subHtml!.startsWith("&#")).toBe(true);
      expect(element.textContent).toBe(caption);
    }
  );

  it("adds no element to the open lightbox", async () => {
    const description = `" onerror="window.probe=1 ${MARKUP}`;
    render(
      <ContentGalleryGrid
        images={[image({ description, caption: `Caption ${MARKUP}` })]}
      />
    );

    fireEvent.click(screen.getByRole("button"));

    await waitFor(() => {
      expect(
        document.querySelector(".lg-container.lg-show .lg-sub-html")
          ?.textContent
      ).toBe(`Caption ${MARKUP}`);
      expect(
        document.querySelector(".lg-current img.lg-object")
      ).not.toBeNull();
    });

    expect(document.querySelector("[onerror]")).toBeNull();
    expect(
      document.querySelector(".lg-current img.lg-object")?.getAttribute("alt")
    ).toBe(description.replaceAll('"', "\u201d"));
  });
});
