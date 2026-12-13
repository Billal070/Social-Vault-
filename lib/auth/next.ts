/**
 * Only allow same-site relative paths after authentication.
 * Rejects absolute URLs, protocol-relative URLs, and backslash tricks.
 */
export function sanitizeNextPath(value: string | null | undefined, fallback = '/dashboard'): string {
  if (!value) return fallback;
  const candidate = value.trim();
  if (!candidate.startsWith('/')) return fallback;
  if (candidate.startsWith('//')) return fallback;
  if (candidate.includes('\\')) return fallback;
  return candidate;
}
