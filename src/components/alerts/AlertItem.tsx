import React, { useMemo, useState } from "react";

import { Box, IconButton } from "@mui/material";
import { useTranslation } from "react-i18next";
import { AlertDto } from "@models/utility-types/alert-dto.model.ts";
import { AppIcon } from "@components/appIcon/AppIcon";
import {
  LazyPicture,
  LazyPictureProps,
} from "@components/lazyPicture/LazyPicture";
import { parseHtml } from "@utils/functions/parseHtml";
import { resolveAlertAppearance } from "./alertAppearance";
import { alertItemStyles } from "./alerts.styles";

export interface AlertItemProps {
  alert: AlertDto;
}

const LOGO_SIZES: LazyPictureProps["sizes"] = [
  { media: "sm-up", width: 260 },
  { width: 700 },
];

export const AlertItem: React.FC<AlertItemProps> = ({ alert }) => {
  const { t } = useTranslation();
  const [isClosed, setIsClosed] = useState(false);

  const appearance = useMemo(() => resolveAlertAppearance(alert), [alert]);

  const title = useMemo(() => {
    if (!alert.title) {
      return null;
    }

    return parseHtml(alert.title);
  }, [alert.title]);

  const text = useMemo(() => {
    if (!alert.text) {
      return null;
    }

    return parseHtml(alert.text);
  }, [alert.text]);

  if (!alert?.id) {
    return null;
  }

  if (isClosed) {
    return null;
  }

  const { media } = appearance;
  const closable = !!alert.closable;

  // Color and symbol carry the severity only visually; without a title the label goes before the text.
  const severityLabel = appearance.labelledSeverity && (
    <Box component="span" className="alert-severity-label">
      {`${
        appearance.labelledSeverity === "warning"
          ? t("alert.severity.warning")
          : t("alert.severity.error")
      }: `}
    </Box>
  );

  return (
    <Box
      className={[
        "alert-item",
        "alert-card",
        appearance.tinted ? "is-tinted" : "",
        closable ? "is-closable" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      sx={alertItemStyles}
      style={
        {
          ...appearance.cssVars,
          "--alert-color": `var(--mf-palette-${appearance.color}-main)`,
          "--alert-on-color": `var(--mf-palette-${appearance.color}-contrastText, #fff)`,
        } as React.CSSProperties
      }
    >
      {media?.kind === "logo" && (
        <Box className="alert-media alert-logo">
          <LazyPicture
            image={media.image}
            placeholder={false}
            sizes={LOGO_SIZES}
            imageProps={{ alt: "" }}
          />
        </Box>
      )}

      {media?.kind === "icon" && (
        <Box className="alert-media alert-tile">
          <AppIcon name={`${media.name}-outline`} />
        </Box>
      )}

      <Box className="alert-body">
        {!!appearance.eyebrow && (
          <Box className="alert-eyebrow">{appearance.eyebrow}</Box>
        )}

        {title ? (
          <Box className="alert-title">
            {severityLabel}
            {title}
          </Box>
        ) : (
          severityLabel
        )}

        {!!text && <Box className="alert-content content-block">{text}</Box>}
      </Box>

      {closable && (
        <IconButton
          className="alert-close"
          size="small"
          aria-label={t("general.actions.close")}
          onClick={() => setIsClosed(true)}
        >
          <AppIcon name="close" />
        </IconButton>
      )}
    </Box>
  );
};
