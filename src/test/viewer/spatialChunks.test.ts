import { describe, expect, it } from 'vitest'
import {
  buildSpatialChunks,
  distanceSquaredToChunk,
  sphereIntersectsChunk,
} from '../../features/viewer/lib/spatialChunks'

describe('spatialChunks', () => {
  it('partitions points while preserving positions and colors', () => {
    const chunks = buildSpatialChunks(
      {
        id: 'fine',
        positions: new Float32Array([-10, 0, 0, -9, 0, 0, 9, 0, 0, 10, 0, 0]),
        colors: new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]),
        pointCount: 4,
        sampled: false,
        sampleStep: 1,
      },
      { min: [-10, 0, 0], max: [10, 0, 0] },
      1,
    )

    expect(chunks.reduce((sum, chunk) => sum + chunk.pointCount, 0)).toBe(4)
    expect(chunks.length).toBeGreaterThan(1)
    expect(chunks.flatMap((chunk) => Array.from(chunk.colors ?? []))).toHaveLength(12)
  })

  it('detects chunks near the camera sphere', () => {
    const chunk = {
      id: 'a',
      positions: new Float32Array([5, 0, 0]),
      pointCount: 1,
      bounds: {
        min: [5, 0, 0] as [number, number, number],
        max: [5, 0, 0] as [number, number, number],
      },
    }
    expect(sphereIntersectsChunk({ x: 0, y: 0, z: 0 }, 5, chunk)).toBe(true)
    expect(sphereIntersectsChunk({ x: 0, y: 0, z: 0 }, 4.9, chunk)).toBe(false)
    expect(distanceSquaredToChunk({ x: 0, y: 0, z: 0 }, chunk)).toBe(25)
  })
})
