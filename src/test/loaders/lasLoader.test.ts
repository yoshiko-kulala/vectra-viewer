import { describe, expect, it } from 'vitest'
import { parseLasToPointCloudData } from '../../features/loaders/lasLoader'

function createLas14Format7Buffer(pointCount: number): ArrayBuffer {
  const headerSize = 375
  const pointRecordLength = 36
  const pointDataOffset = headerSize
  const totalSize = headerSize + pointRecordLength * pointCount
  const buffer = new ArrayBuffer(totalSize)
  const view = new DataView(buffer)

  view.setUint8(0, 'L'.charCodeAt(0))
  view.setUint8(1, 'A'.charCodeAt(0))
  view.setUint8(2, 'S'.charCodeAt(0))
  view.setUint8(3, 'F'.charCodeAt(0))

  view.setUint8(24, 1)
  view.setUint8(25, 4)

  view.setUint16(94, headerSize, true)
  view.setUint32(96, pointDataOffset, true)
  view.setUint8(104, 7)
  view.setUint16(105, pointRecordLength, true)

  view.setUint32(107, 0, true)
  view.setBigUint64(247, BigInt(pointCount), true)

  view.setFloat64(131, 0.01, true)
  view.setFloat64(139, 0.01, true)
  view.setFloat64(147, 0.01, true)
  view.setFloat64(155, 0, true)
  view.setFloat64(163, 0, true)
  view.setFloat64(171, 0, true)

  for (let i = 0; i < pointCount; i += 1) {
    const base = pointDataOffset + i * pointRecordLength
    view.setInt32(base, 100 + i, true)
    view.setInt32(base + 4, 200 + i, true)
    view.setInt32(base + 8, 300 + i, true)
    view.setUint16(base + 12, 500 + i, true)
    view.setUint16(base + 30, 65535, true)
    view.setUint16(base + 32, 32768, true)
    view.setUint16(base + 34, 0, true)
  }

  return buffer
}

describe('parseLasToPointCloudData', () => {
  it('parses LAS 1.4 format 7 and normalizes RGB/intensity', () => {
    const data = parseLasToPointCloudData(createLas14Format7Buffer(1))

    expect(data.pointCount).toBe(1)
    expect(data.sourcePointCount).toBe(1)
    expect(data.sampled).toBe(false)
    expect(Array.from(data.positions)).toEqual([1, 2, 3])
    expect(Array.from(data.intensity ?? [])).toEqual([500])
    expect(Array.from(data.colors ?? [])).toEqual([255, 128, 0])
    expect(data.attributes.hasRGB).toBe(true)
    expect(data.attributes.hasIntensity).toBe(true)
  })

  it('samples large data when maxPoints is exceeded', () => {
    const data = parseLasToPointCloudData(createLas14Format7Buffer(10), { maxPoints: 3 })

    expect(data.sourcePointCount).toBe(10)
    expect(data.sampled).toBe(true)
    expect(data.sampleStep).toBe(3)
    expect(data.pointCount).toBe(3)
    expect(data.lodLevels?.map((level) => level.id)).toEqual(['coarse', 'medium', 'fine'])
    expect(data.lodLevels?.map((level) => level.pointCount)).toEqual([3, 6, 10])
  })
})
