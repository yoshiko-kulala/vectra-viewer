import { describe, expect, it } from 'vitest'
import { resolveAttachmentPath } from '../../features/annotations/attachmentPath'

describe('resolveAttachmentPath', () => {
  it('keeps absolute http url unchanged', () => {
    expect(resolveAttachmentPath('https://example.com/doc.pdf')).toBe('https://example.com/doc.pdf')
  })

  it('keeps root relative path unchanged', () => {
    expect(resolveAttachmentPath('/docs/note.txt')).toBe('/docs/note.txt')
  })

  it('resolves relative path under /sample-data', () => {
    expect(resolveAttachmentPath('./docs/guide_a.pdf')).toBe('/sample-data/docs/guide_a.pdf')
  })
})
