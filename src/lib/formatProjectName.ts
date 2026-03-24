export function formatProjectName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ')
}
