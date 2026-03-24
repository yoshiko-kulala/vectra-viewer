import { describe, expect, it } from 'vitest'
import { parseLasToPointCloudData } from '../../features/loaders/lasLoader'

function createLas14Format7SinglePointBuffer(): ArrayBuffer {
  const headerSize = 375
  const pointRecordLength = 36
  const pointCount = 1
  const pointDataOffset = headerSize
  const totalSize = headerSize + pointRecordLength * pointCount
  const buffer = new ArrayBuffer(totalSize)
  const view = new DataView(buffer)

  // Signature: LASF
  view.setUint8(0, 'L'.charCodeAt(0))
  view.setUint8(1, 'A'.charCodeAt(0))
  view.setUint8(2, 'S'.charCodeAt(0))
  view.setUint8(3, 'F'.charCodeAt(0))

  // Version 1.4
  view.setUint8(24, 1)
  view.setUint8(25, 4)

  // Header / point data info
  view.setUint16(94, headerSize, true)
  view.setUint32(96, pointDataOffset, true)
  view.setUint8(104, 7) // point format 7
  view.setUint16(105, pointRecordLength, true)

  // Legacy point count = 0, extended point count = 1
  view.setUint32(107, 0, true)
  view.setBigUint64(247, BigInt(1), true)

  // Scale and offset
  view.setFloat64(131, 0.01, true)
  view.setFloat64(139, 0.01, true)
  view.setFloat64(147, 0.01, true)
  view.setFloat64(155, 0, true)
  view.setFloat64(163, 0, true)
  view.setFloat64(171, 0, true)

  // Single point record (format 7)
  const base = pointDataOffset
  view.setInt32(base, 100, true) // x -> 1.00
  view.setInt32(base + 4, 200, true) // y -> 2.00
  view.setInt32(base + 8, 300, true) // z -> 3.00
  view.setUint16(base + 12, 500, true) // intensity
  view.setUint16(base + 30, 65535, true) // r (16-bit)
  view.setUint16(base + 32, 32768, true) // g (16-bit)
  view.setUint16(base + 34, 0, true) // b (16-bit)

  return buffer
}

describe('parseLasToPointCloudData', () => {
  it('parses LAS 1.4 format 7 and normalizes RGB/intensity', () => {
    const data = parseLasToPointCloudData(createLas14Format7SinglePointBuffer())

    expect(data.pointCount).toBe(1)
    expect(Array.from(data.positions)).toEqual([1, 2, 3])
    expect(Array.from(data.intensity ?? [])).toEqual([500])
    expect(Array.from(data.colors ?? [])).toEqual([255, 128, 0])
    expect(data.attributes.hasRGB).toBe(true)
    expect(data.attributes.hasIntensity).toBe(true)
  })
})
