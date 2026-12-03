export interface ProjectCastDto {
  id: number;
  name: string;
  url: string;
  title: string;
  description?: string;
  hash?: string;
  /** Position in the admin order of the casts, from 0. Missing in data stored before the API delivered it. */
  sort?: number;
}
