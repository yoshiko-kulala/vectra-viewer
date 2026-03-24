import { describe, expect, it } from 'vitest'
import { formatProjectName } from '../lib/formatProjectName'

describe('formatProjectName', () => {
  it('trims leading and trailing spaces', () => {
    expect(formatProjectName('  vectra viewer  ')).toBe('vectra viewer')
  })

  it('collapses repeated spaces', () => {
    expect(formatProjectName('vectra    point   cloud')).toBe('vectra point cloud')
  })
})
