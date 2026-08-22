import { describe, expect, it } from 'vitest'
import { parsePlyToPointCloudData } from '../../features/loaders/plyLoader'

function createBinaryPly(pointCount: number): ArrayBuffer {
  const header = [
    'ply',
    'format binary_little_endian 1.0',
    `element vertex ${pointCount}`,
    'property float x',
    'property float y',
    'property float z',
    'property uchar red',
    'property uchar green',
    'property uchar blue',
    'end_header',
    '',
  ].join('\n')
  const headerBytes = new TextEncoder().encode(header)
  const recordLength = 15
  const buffer = new ArrayBuffer(headerBytes.length + pointCount * recordLength)
  new Uint8Array(buffer).set(headerBytes)
  const view = new DataView(buffer)
  for (let i = 0; i < pointCount; i += 1) {
    const offset = headerBytes.length + i * recordLength
    view.setFloat32(offset, i + 0.25, true)
    view.setFloat32(offset + 4, i + 0.5, true)
    view.setFloat32(offset + 8, i + 0.75, true)
    view.setUint8(offset + 12, i)
    view.setUint8(offset + 13, i + 1)
    view.setUint8(offset + 14, i + 2)
  }
  return buffer
}

describe('parsePlyToPointCloudData', () => {
  it('parses binary little-endian XYZ/RGB vertices', () => {
    const data = parsePlyToPointCloudData(createBinaryPly(2))

    expect(data.pointCount).toBe(2)
    expect(data.sourcePointCount).toBe(2)
    expect(Array.from(data.positions)).toEqual([0.25, 0.5, 0.75, 1.25, 1.5, 1.75])
    expect(Array.from(data.colors ?? [])).toEqual([0, 1, 2, 1, 2, 3])
    expect(data.attributes.hasRGB).toBe(true)
    expect(data.attributes.hasIntensity).toBe(false)
  })

  it('builds three LOD levels when the point limit is exceeded', () => {
    const data = parsePlyToPointCloudData(createBinaryPly(20), { maxPoints: 3 })

    expect(data.sourcePointCount).toBe(20)
    expect(data.pointCount).toBe(3)
    expect(data.sampled).toBe(true)
    expect(data.lodLevels?.map((level) => level.pointCount)).toEqual([3, 6, 12])
  })

  it('rejects ASCII PLY with a clear error', () => {
    const buffer = new TextEncoder().encode(
      'ply\nformat ascii 1.0\nelement vertex 1\nproperty float x\nproperty float y\nproperty float z\nend_header\n0 0 0\n',
    ).buffer

    expect(() => parsePlyToPointCloudData(buffer)).toThrow('binary_little_endian')
  })
})
