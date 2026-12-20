import { ImageDto } from "@models/image-dto.model";
import { AlertColor, AlertDto } from "@models/utility-types/alert-dto.model";
import { themeVarsToCssVars } from "@src/store/projects/themeVarsToCssVars";
import { AlertIconName, isAlertIconName } from "./alertIcons";

export type AlertMedia =
  | { kind: "logo"; image: ImageDto }
  | {
      kind: "icon";
      name: AlertIconName | "alert-circle" | "checkmark-circle";
    }
  | null;

export interface AlertAppearance {
  color: AlertColor | "projectPrimary";
  cssVars?: Record<string, string>;
  media: AlertMedia;
  eyebrow?: string;
  tinted: boolean;
  /** Severity that screen readers announce before the content. */
  labelledSeverity?: "warning" | "error";
}

const COLORS: readonly string[] = [
  "primary",
  "secondary",
  "success",
  "warning",
  "error",
  "info",
];

/**
 * Derives color, media and labels of an alert. Tolerates legacy stored data:
 * unknown colors and icons are treated as unset, `type` and `classes` are ignored.
 */
export const resolveAlertAppearance = (alert: AlertDto): AlertAppearance => {
  const project = alert.project;
  const severity = alert.severity;

  let color: AlertAppearance["color"] = "projectPrimary";
  let cssVars: Record<string, string> | undefined;

  // An empty main color would leave the card with the page color instead of the next fallback.
  const hasMain =
    Array.isArray(project?.theme_vars) &&
    project.theme_vars.some(
      (item) =>
        item?.name === "main" &&
        typeof item.value === "string" &&
        item.value.trim() !== ""
    );

  if (hasMain) {
    cssVars = themeVarsToCssVars(project?.theme_vars);
  } else if (typeof alert.color === "string" && COLORS.includes(alert.color)) {
    color = alert.color;
  } else if (
    severity === "success" ||
    severity === "warning" ||
    severity === "error"
  ) {
    color = severity;
  }

  let media: AlertMedia = null;

  if (project?.logo_square) {
    media = { kind: "logo", image: project.logo_square };
  } else if (isAlertIconName(alert.icon)) {
    media = { kind: "icon", name: alert.icon };
  } else if (severity === "warning") {
    media = { kind: "icon", name: "warning" };
  } else if (severity === "error") {
    media = { kind: "icon", name: "alert-circle" };
  } else if (severity === "success") {
    media = { kind: "icon", name: "checkmark-circle" };
  }

  return {
    color: cssVars ? "projectPrimary" : color,
    cssVars,
    media,
    eyebrow: project ? project.title : undefined,
    tinted: !cssVars && (color === "warning" || color === "error"),
    labelledSeverity:
      severity === "warning" || severity === "error" ? severity : undefined,
  };
};
