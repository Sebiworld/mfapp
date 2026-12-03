import { ImageDto } from "@models/image-dto.model";
import { TemplateDto } from "@models/template-dto.model";

/**
 * Exception to the automatic layout of a role page, already inherited from ancestors by the API.
 * A missing or unknown value means automatic.
 */
export type RoleDisplay = "group_image" | "portraits" | "by_cast" | "hidden";

export interface ProjectRoleDto {
  id: number;
  name: string;
  url: string;
  template: TemplateDto;
  title: string;
  headline?: string;
  main_image?: ImageDto;
  dont_crop_main_image?: boolean;
  description?: string;
  amount?: number;
  participants?: ProjectRoleParticipantDto[];
  display?: RoleDisplay;
  child_ids?: number[];
  hash?: string;
}

export interface ProjectRoleParticipantDto {
  season_ids?: number[];
  cast_ids?: number[];
  portrait_ids?: number[];
  amount_positions_available?: number;
}

export interface ProjectRolesContainerDto {
  id: number;
  name: string;
  url: string;
  template: TemplateDto;
  title: string;
  headline?: string;
  display?: RoleDisplay;
  child_ids?: number[];
  hash?: string;
}
