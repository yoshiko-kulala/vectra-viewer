export function resolveAttachmentPath(pathOrUrl: string): string {
  const trimmed = pathOrUrl.trim()
  if (trimmed === '') {
    return ''
  }

  if (/^(https?:|data:)/i.test(trimmed)) {
    return trimmed
  }

  if (trimmed.startsWith('/')) {
    return trimmed
  }

  const normalized = trimmed
    .replace(/\\/g, '/')
    .replace(/^\.\//, '')
    .replace(/^\/+/, '')

  return '/sample-data/' + normalized
}
