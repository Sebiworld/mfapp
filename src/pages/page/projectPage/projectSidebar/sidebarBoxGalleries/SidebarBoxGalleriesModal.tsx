import { getProjectColorVars } from "@utils/functions/getProjectColorVars";
import { useTranslation } from "react-i18next";
import { isValidArray } from "@utils/functions/isValidArray";

import { Box, Button, IconButton, Modal, Paper } from "@mui/material";
import { CSSProperties, MouseEvent, useCallback, useState } from "react";
import { ProjectDetailsDto } from "@models/project-dto.model";
import CloseIcon from "@mui/icons-material/Close";
import { SidebarBoxGalleries } from "./SidebarBoxGalleries";
import { galleryActionStyles } from "./sidebarBoxGalleries.styles";

import { ModalTransition } from "@components/modals/ModalTransition";

type SidebarBoxGalleriesData = ProjectDetailsDto["images"];

export interface SidebarBoxGalleriesModalProps {
  data?: SidebarBoxGalleriesData;
  type?: string;
}

export const SidebarBoxGalleriesModal: React.FC<
  SidebarBoxGalleriesModalProps
> = ({ data, type }) => {
  const { t } = useTranslation();

  const [isOpen, setIsOpen] = useState<boolean>(false);
  // The lightbox lives outside the modal: while it is shown, the modal must not take the focus or the Escape key.
  const [isLightboxOpen, setIsLightboxOpen] = useState<boolean>(false);
  const [colorVars, setColorVars] = useState<CSSProperties>({});
  const [actionsElement, setActionsElement] = useState<HTMLElement | null>(
    null
  );

  const onOpen = useCallback((event: MouseEvent<HTMLElement>) => {
    setColorVars(getProjectColorVars(event.currentTarget));
    setIsOpen(true);
  }, []);

  const onLightboxOpen = useCallback(() => {
    setIsLightboxOpen(true);
  }, []);

  const onClose = useCallback(() => {
    setIsLightboxOpen(false);
    setIsOpen(false);
  }, []);

  if (!isValidArray(data?.galleries) || !data?.galleries.length) {
    return null;
  }

  return (
    <>
      <Button color="projectPrimary" variant="contained" onClick={onOpen}>
        {t("project.galleries.title")}
      </Button>

      <Modal
        className="sidebar-box-galleries-modal"
        data-testid="sidebar-box-galleries-modal"
        open={isOpen}
        onClose={onClose}
        closeAfterTransition
        disableEnforceFocus={isLightboxOpen}
        disableEscapeKeyDown={isLightboxOpen}
      >
        <ModalTransition in={isOpen}>
          <Paper
            className="modal-container"
            variant="outlined"
            style={colorVars}
          >
            <Box className="modal-header">
              <Box className="title">{t("project.galleries.title")}</Box>

              <Box className="actions">
                <Box
                  className="gallery-actions"
                  ref={setActionsElement}
                  sx={{ display: "flex", ...galleryActionStyles }}
                />
                <IconButton
                  title={t("general.actions.close")}
                  onClick={onClose}
                  className="close-button"
                >
                  <CloseIcon />
                </IconButton>
              </Box>
            </Box>

            <Box className="modal-content">
              <SidebarBoxGalleries
                data={data}
                showTitle={false}
                onLightboxOpen={onLightboxOpen}
                onClose={onClose}
                actionsContainer={actionsElement}
                type={type}
              ></SidebarBoxGalleries>
            </Box>
          </Paper>
        </ModalTransition>
      </Modal>
    </>
  );
};
