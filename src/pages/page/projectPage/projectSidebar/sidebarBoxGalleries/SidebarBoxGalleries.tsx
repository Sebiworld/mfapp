import { useTranslation } from "react-i18next";
import { isValidArray } from "@utils/functions/isValidArray";

import { Box, Button, Typography } from "@mui/material";
import { sidebarBoxGalleriesStyles } from "./sidebarBoxGalleries.styles";
import { useMemo, useState } from "react";
import { ProjectDetailsDto } from "@models/project-dto.model";
import { ImageDto } from "@models/image-dto.model";
import { ContentGallerySlider } from "@components/contentBlocks/variants/contentGallery/galleryTypes/contentGallerySlider/ContentGallerySlider";
import { Link } from "react-router";
import { getGalleryFrameRatio } from "./getGalleryFrameRatio";

type SidebarBoxGalleriesData = ProjectDetailsDto["images"];

export interface SidebarBoxGalleriesProps {
  data?: SidebarBoxGalleriesData;
  type?: string;
  showTitle?: boolean;
  /** Called when the gallery's lightbox opens. */
  onLightboxOpen?: () => void;
  /** Called when the box is left: after the lightbox closed, or on the link to all galleries. */
  onClose?: () => void;
  /**
   * Where to show the previous/next buttons, e.g. a dialog header. `undefined`: in the row of the box title; `null`:
   * the place is not yet there.
   */
  actionsContainer?: HTMLElement | null;
}

export const SidebarBoxGalleries: React.FC<SidebarBoxGalleriesProps> = ({
  data,
  showTitle,
  onLightboxOpen,
  onClose,
  actionsContainer,
}) => {
  const { t } = useTranslation();
  const [titleActions, setTitleActions] = useState<HTMLElement | null>(null);

  const gallery = useMemo(
    () =>
      data?.galleries.filter(
        (item) => isValidArray(item.images) && item.images.length
      )?.[0],
    [data?.galleries]
  );

  const frameRatio = useMemo(
    () => getGalleryFrameRatio((gallery?.images as ImageDto[]) ?? []),
    [gallery]
  );

  if (!isValidArray(data?.galleries) || !data?.galleries.length) {
    return null;
  }

  return (
    <Box
      className={`sidebar-box sidebar-box-galleries`}
      data-testid={`sidebar-box-galleries`}
      sx={sidebarBoxGalleriesStyles}
    >
      {showTitle !== false && (
        <Typography className="box-title" variant="h3">
          {t(`project.galleries.title`)}
        </Typography>
      )}

      {showTitle !== false && actionsContainer === undefined && (
        <Box className="box-actions" ref={setTitleActions} />
      )}

      {gallery && (
        <Box
          className="gallery-frame"
          data-frame-ratio={frameRatio.toFixed(3)}
          style={{ aspectRatio: frameRatio }}
        >
          <Box className="gallery">
            <ContentGallerySlider
              images={gallery.images as ImageDto[]}
              detailLink={gallery.url}
              onOpen={onLightboxOpen}
              onClose={onClose}
              actionsContainer={
                actionsContainer === undefined ? titleActions : actionsContainer
              }
            />
          </Box>
        </Box>
      )}

      {!!data?.galleries_page_url && (
        <Button
          variant="contained"
          color="projectPrimary"
          component={Link}
          to={data.galleries_page_url}
          size="small"
          sx={{ display: "flex", width: "fit-content" }}
          onClick={onClose}
        >
          {t("project.galleries.more")}
        </Button>
      )}
    </Box>
  );
};
