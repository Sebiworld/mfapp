import { ProjectPortraitDto } from "@models/project-role/project-portrait-dto.model";
import { getRandomNumberBetween } from "@utils/functions/getRandomNumberBetween";
import { useMemo } from "react";

const placeholderPathsMale = [
  "/img/portrait-single/portrait-placeholder-single-1.jpg",
  "/img/portrait-single/portrait-placeholder-single-2.jpg",
  "/img/portrait-single/portrait-placeholder-single-4.jpg",
  "/img/portrait-single/portrait-placeholder-single-13.jpg",
];

const placeholderPathsFemale = [
  "/img/portrait-single/portrait-placeholder-single-3.jpg",
  "/img/portrait-single/portrait-placeholder-single-6.jpg",
  "/img/portrait-single/portrait-placeholder-single-7.jpg",
];

const placeholderPathsRandom = [
  "/img/portrait-single/portrait-placeholder-single-5.jpg",
  "/img/portrait-single/portrait-placeholder-single-8.jpg",
  "/img/portrait-single/portrait-placeholder-single-9.jpg",
  "/img/portrait-single/portrait-placeholder-single-10.jpg",
  "/img/portrait-single/portrait-placeholder-single-11.jpg",
  "/img/portrait-single/portrait-placeholder-single-12.jpg",
];

/**
 * Picks a stand-in image for a portrait without a photo, matching its `portrait_mode`; stable while the portrait
 * stays the same.
 * @param portrait Portrait to find a placeholder image for.
 * @returns Path of the placeholder image.
 */
export const usePortraitPlaceholder = (
  portrait: Pick<ProjectPortraitDto, "last_name" | "portrait_mode">
): string =>
  useMemo(() => {
    let placeholderPaths = [];
    if (
      !portrait.portrait_mode ||
      portrait.portrait_mode === "male" ||
      portrait.portrait_mode === "random"
    ) {
      placeholderPaths.push(...placeholderPathsMale);
    }

    if (
      portrait.portrait_mode === "female" ||
      portrait.portrait_mode === "random"
    ) {
      placeholderPaths.push(...placeholderPathsFemale);
    }

    if (portrait.portrait_mode === "random") {
      placeholderPaths.push(...placeholderPathsRandom);
    }

    if (portrait.last_name?.toLowerCase() === "schendel") {
      placeholderPaths = placeholderPathsRandom;
    }

    const placeholderIndex = getRandomNumberBetween(
      0,
      placeholderPaths.length - 1
    );

    return placeholderPaths[placeholderIndex];
  }, [portrait.last_name, portrait.portrait_mode]);
