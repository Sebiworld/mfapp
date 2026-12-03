import { useMediaQuery } from "@mui/material";

/**
 * Widths at which the list rows have room for the cast columns side by side: from a tablet width up to just
 * below the width where the sidebar appears, and again from a wide desktop on, where the sidebar leaves enough
 * of the page. In between and below, every row carries its own cast labels.
 */
export const CAST_TABLE_QUERY =
  "(min-width: 700px) and (max-width: 899.95px), (min-width: 1200px)";

/** True when the list shows cast columns as a table with a shared, sticky header. */
export const useCastTable = (): boolean =>
  useMediaQuery(CAST_TABLE_QUERY, { noSsr: true });
