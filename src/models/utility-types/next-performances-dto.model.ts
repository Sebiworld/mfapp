import { CastDto } from "./performance-dto.model";

/** One performance as listed by `GET /performances/next`. */
export interface NextPerformanceItemDto {
  id: number;
  title: string;
  /** Start in seconds. */
  timestamp: number;
  timestamp_until: number | null;
  /** Admission into the foyer, minutes before the start; 0 means no admission time, `null` not maintained. */
  admission_minutes: number | null;
  /** Admission into the hall, minutes before the start; 0 means no admission time, `null` not maintained. */
  hall_admission_minutes: number | null;
  ticket_url: string | null;
  event: { id: number; title: string };
  project: { id: number; title: string; url: string };
  casts: CastDto[];
  /**
   * `true` when a guest may see the performance. Missing (older backend) counts as not public: then the summary may
   * belong to a project that is not released yet.
   */
  is_public?: boolean;
}

/**
 * Response of `GET /performances/next`. `current` runs from the first admission (foyer or hall) until the end,
 * `next` is the earliest later performance that is not `current`.
 */
export interface NextPerformancesDto {
  current: NextPerformanceItemDto | null;
  next: NextPerformanceItemDto | null;
  hash: string;
}
