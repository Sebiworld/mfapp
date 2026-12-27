const HTML_REPLACEMENTS: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/**
 * Masks a text for a place that reads it as HTML, so that it shows as written.
 * @param text Plain text.
 * @returns The text with the HTML characters replaced by entities.
 */
export const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (character) => HTML_REPLACEMENTS[character]);
