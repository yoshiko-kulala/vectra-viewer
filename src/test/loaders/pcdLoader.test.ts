import { describe, expect, it } from 'vitest'
import { loadPcdFromArrayBuffer } from '../../features/loaders/pcdLoader'
import { SAMPLE_PCD_ASCII } from '../../features/loaders/samplePcd'

describe('loadPcdFromArrayBuffer', () => {
  it('parses sample ascii pcd into internal point cloud format', async () => {
    const buffer = new TextEncoder().encode(SAMPLE_PCD_ASCII).buffer
    const data = await loadPcdFromArrayBuffer(buffer)

    expect(data.pointCount).toBe(12)
    expect(data.sourcePointCount).toBe(12)
    expect(data.sampled).toBe(false)
    expect(data.sampleStep).toBe(1)
    expect(data.positions.length).toBe(36)
    expect(data.attributes.hasRGB).toBe(false)
    expect(data.attributes.hasIntensity).toBe(false)
    expect(data.bounds).toBeDefined()
  })
})
