import { getImageFileUrl } from "@components/lazyPicture/getImageFileUrl";
import { getImageVariantUrls } from "@components/lazyPicture/getImageVariantUrls";
import { ImageDto } from "@models/image-dto.model";
import { convertHtmlEntities } from "@utils/functions/convertHtmlEntities";
import { escapeHtml } from "@utils/functions/escapeHtml";
import { isValidArray } from "@utils/functions/isValidArray";
import { getMimetypeForExtension } from "@utils/functions/mimetype/getMimetypeForExtension";
import { GalleryItem } from "lightgallery/lg-utils";

/**
 * Prepares a text lightGallery puts between double quotes into its markup, and also sets as a plain `alt`. Only the
 * double quote could end the attribute; a typographic one reads the same in both places, unlike an entity.
 * @param value Text of the backend, possibly with HTML entities.
 * @returns The text.
 */
const toAttributeText = (value: string): string =>
  convertHtmlEntities(value).replaceAll('"', "\u201d");

/**
 * Prepares a caption lightGallery sets as HTML: it shows as written, only line break tags stay.
 * @param value Caption of the backend, possibly with HTML entities.
 * @returns The HTML.
 */
const toCaptionHtml = (value: string): string =>
  value
    .split(/<br\s*\/?>/i)
    .map((line) => escapeHtml(convertHtmlEntities(line)))
    .join("<br>")
    // lightGallery reads a caption starting with "." or "#" as a selector of another element.
    .replace(/^\./, "&#46;")
    .replace(/^#/, "&#35;");

/**
 * Builds the lightbox items (file, thumbnail and responsive sources) of images.
 * @param images Images of the gallery.
 * @param unlockKey Key of the password protected page the images belong to, if any.
 * @returns One item per image, or `undefined` without images.
 */
export const getGalleryItemsFromImages = (
  images: ImageDto[],
  unlockKey?: string
): GalleryItem[] | undefined => {
  if (!isValidArray(images) || !images.length) {
    return undefined;
  }

  return images.map((image) => {
    const output: GalleryItem = {
      id: `${image.page_id}#${image.basename}`,
    };

    if (image.width && image.height) {
      output.size = `${image.width}#${image.height}`;
      output.width = `${image.width}`;
      output.height = `${image.height}`;
    }

    if (image.description) {
      const description = toAttributeText(image.description);
      output.title = description;
      output.alt = description;
    }

    if (image.caption) {
      output.subHtml = toCaptionHtml(image.caption);
    }

    const fileUrl = getImageFileUrl(image, {}, unlockKey);
    output.src = fileUrl;
    output.downloadUrl = fileUrl;

    const imageUrls = getImageVariantUrls(
      image,
      {
        thumb: { height: 300 },
        webp500px1x: { width: 500, webp: true },
        webp500px2x: { width: 1000, webp: true },
        normal500px1x: { width: 500 },
        normal500px2x: { width: 1000 },
        webp800px1x: { width: 800, webp: true },
        webp800px2x: { width: 1600, webp: true },
        normal800px1x: { width: 800 },
        normal800px2x: { width: 1600 },
        webp1x: { width: 1200, webp: true },
        webp2x: { width: 2400, webp: true },
        normal1x: { width: 1200 },
        normal2x: { width: 2400 },
      },
      unlockKey
    );

    output.thumb = imageUrls.thumb;

    output.sources = [
      {
        media: "(max-width: 500px)",
        srcset: `${imageUrls.webp500px1x} 1x, ${imageUrls.webp500px2x} 2x`,
        type: "image/webp",
      },
      {
        media: "(max-width: 500px)",
        srcset: `${imageUrls.normal500px1x} 1x, ${imageUrls.normal500px2x} 2x`,
        type: getMimetypeForExtension(image.ext),
      },
      {
        media: "(max-width: 800px)",
        srcset: `${imageUrls.webp800px1x} 1x, ${imageUrls.webp800px2x} 2x`,
        type: "image/webp",
      },
      {
        media: "(max-width: 800px)",
        srcset: `${imageUrls.normal800px1x} 1x, ${imageUrls.normal800px2x} 2x`,
        type: getMimetypeForExtension(image.ext),
      },
      {
        srcset: `${imageUrls.webp1x} 1x, ${imageUrls.webp2x} 2x`,
        type: "image/webp",
      },
      {
        srcset: `${imageUrls.normal1x} 1x, ${imageUrls.normal2x} 2x`,
        type: getMimetypeForExtension(image.ext),
      },
    ];

    return output;
  });
};
