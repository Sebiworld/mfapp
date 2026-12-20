export const ALERT_ICON_NAMES = [
  "calendar",
  "ticket",
  "star",
  "megaphone",
  "musical-notes",
  "people",
  "gift",
  "heart",
  "mail",
  "time",
  "information-circle",
  "warning",
] as const;

export type AlertIconName = (typeof ALERT_ICON_NAMES)[number];

export const isAlertIconName = (name: unknown): name is AlertIconName =>
  typeof name === "string" &&
  (ALERT_ICON_NAMES as readonly string[]).includes(name);
