import { ImageDto } from "@models/image-dto.model";

export type AlertColor =
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "error"
  | "info";

export interface AlertProjectDto {
  id: number;
  title?: string;
  logo_square?: ImageDto;
  theme_vars?: { name: string; value: string }[];
}

export interface AlertDto {
  id?: number;
  title?: string;
  text?: string;
  severity?: "success" | "info" | "warning" | "error" | null;
  color?: AlertColor | null;
  icon?: string | null;
  closable?: boolean;
  project?: AlertProjectDto;
}
