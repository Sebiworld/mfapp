import { ImageDto } from "./image-dto.model";

export interface PermissionDto {
  id: number;
  name: string;
  title: string;
}

export interface RoleDto {
  id: number;
  name: string;
  title: string;
  description?: string;
  project_id?: number;
}

export interface UserDto {
  id: string;
  name: string;
  first_name?: string;
  last_name?: string;
  birthdate?: string;
  contact_email?: string;
  description?: string;
  main_image?: ImageDto;
  isLoggedIn?: boolean;
  roles?: RoleDto[];
  permissions?: PermissionDto[];
  /** Sign-in address; empty for a guest. */
  email?: string;
  /** E-mail address and password of this account can only be changed in the backend admin. */
  account_managed_in_admin?: boolean;
  hash?: string;
}
