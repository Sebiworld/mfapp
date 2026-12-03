import { ImageDto } from "@models/image-dto.model";
import { Box, Button, IconButton } from "@mui/material";

import { Swiper, SwiperRef, SwiperSlide } from "swiper/react";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

// Import Swiper React components
import { Thumbs, Pagination, Virtual } from "swiper/modules";

// Import Swiper styles
import "swiper/css/bundle";
import { ContentGallerySliderItem } from "./ContentGallerySliderItem";
import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface ContentGallerySliderDefaultProps {
  images: ImageDto[];
  activeIndex: number;
  setActiveIndex: React.Dispatch<React.SetStateAction<number>>;
  openGallery: (index: number) => void;
  detailLink?: string;
  onLinkClick?: () => void;
  /**
   * Where to show the previous/next buttons instead of next to the slider. `undefined`: next to the slider; `null`:
   * not yet known, so the buttons are not shown; an element: the buttons are shown in it.
   */
  actionsContainer?: HTMLElement | null;
}

export const ContentGallerySliderDefault: React.FC<
  ContentGallerySliderDefaultProps
> = ({
  images,
  setActiveIndex,
  openGallery,
  activeIndex,
  detailLink,
  onLinkClick,
  actionsContainer,
}) => {
  const { t } = useTranslation();
  const swiperElRef = useRef<SwiperRef | null>(null);

  const [allowSlidePrev, setAllowSlidePrev] = useState<boolean>(true);
  const [allowSlideNext, setAllowSlideNext] = useState<boolean>(true);

  useEffect(() => {
    swiperElRef.current?.swiper?.slideTo(activeIndex, 0);
  }, [activeIndex]);

  const slidePrev = () => swiperElRef.current?.swiper.slidePrev();
  const slideNext = () => swiperElRef.current?.swiper.slideNext();

  return (
    <Box className="slider-wrapper default-slider">
      <Swiper
        init={true}
        modules={[Thumbs, Pagination, Virtual]}
        // In a place of its own (the sidebar) each slide fills the frame; elsewhere slides keep their size.
        slidesPerView={actionsContainer === undefined ? "auto" : 1}
        spaceBetween={16}
        centeredSlides={false}
        virtual
        onInit={(swiper) => {
          setAllowSlidePrev(!swiper.isBeginning);
          setAllowSlideNext(!swiper.isEnd);
        }}
        onReachBeginning={() => {
          setAllowSlidePrev(false);
        }}
        onReachEnd={() => {
          setAllowSlideNext(false);
        }}
        onFromEdge={() => {
          setAllowSlidePrev(true);
          setAllowSlideNext(true);
        }}
        onSlideChange={(swiper) => {
          setActiveIndex(swiper.activeIndex);
        }}
        ref={swiperElRef}
      >
        {images?.map((image, index) => (
          <SwiperSlide
            virtualIndex={index}
            key={`${image.page_id}#${image.basename}`}
          >
            <ContentGallerySliderItem
              index={index}
              image={image}
              openGallery={openGallery}
              detailLink={detailLink}
              onLinkClick={onLinkClick}
            />
          </SwiperSlide>
        ))}
      </Swiper>

      {actionsContainer === undefined ? (
        <>
          <Button
            className="swiper-action action-prev icon-only"
            variant="contained"
            startIcon={<ArrowBackIcon />}
            onClick={slidePrev}
            title={t("general.actions.previous")}
            disabled={!allowSlidePrev}
          ></Button>

          <Button
            className="swiper-action action-next icon-only"
            variant="contained"
            startIcon={<ArrowForwardIcon />}
            onClick={slideNext}
            title={t("general.actions.forward")}
            disabled={!allowSlideNext}
          ></Button>
        </>
      ) : (
        actionsContainer &&
        createPortal(
          <>
            <IconButton
              className="swiper-action action-prev icon-only"
              onClick={slidePrev}
              title={t("general.actions.previous")}
              aria-label={t("general.actions.previous")}
              disabled={!allowSlidePrev}
            >
              <ArrowBackIcon />
            </IconButton>

            <IconButton
              className="swiper-action action-next icon-only"
              onClick={slideNext}
              title={t("general.actions.forward")}
              aria-label={t("general.actions.forward")}
              disabled={!allowSlideNext}
            >
              <ArrowForwardIcon />
            </IconButton>
          </>,
          actionsContainer
        )
      )}
    </Box>
  );
};
