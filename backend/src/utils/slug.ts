/**
 * URL-safe slug generator used for canonical specialty records.
 */

/**
 * Converts a display name (e.g., "Obstetrics & Gynecology") to a kebab-case slug.
 */
export function toSlug(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}
