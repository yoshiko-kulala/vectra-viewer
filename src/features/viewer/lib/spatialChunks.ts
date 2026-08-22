import type {
  PointCloudData,
  PointCloudLodLevel,
  PointCloudSpatialChunk,
} from '../../../types/pointCloud'

type MutableChunk = {
  id: string
  sourceIndices: number[]
  min: [number, number, number]
  max: [number, number, number]
}

export const DEFAULT_SPATIAL_CHUNK_TARGET_POINTS = 4_000
export const MAX_SPATIAL_GRID_DIVISIONS = 16

function resolveGridDivisions(pointCount: number, targetPoints: number): number {
  const desiredCells = Math.max(1, Math.ceil(pointCount / Math.max(1, targetPoints)))
  return Math.min(MAX_SPATIAL_GRID_DIVISIONS, Math.max(1, Math.ceil(Math.cbrt(desiredCells))))
}

function axisCell(value: number, min: number, max: number, divisions: number): number {
  const size = max - min
  if (size <= 1e-9) return 0
  return Math.min(divisions - 1, Math.max(0, Math.floor(((value - min) / size) * divisions)))
}

export function buildSpatialChunks(
  level: PointCloudLodLevel,
  bounds: NonNullable<PointCloudData['bounds']>,
  targetPoints = DEFAULT_SPATIAL_CHUNK_TARGET_POINTS,
): PointCloudSpatialChunk[] {
  if (level.pointCount === 0) return []

  const divisions = resolveGridDivisions(level.pointCount, targetPoints)
  const chunksById = new Map<string, MutableChunk>()

  for (let pointIndex = 0; pointIndex < level.pointCount; pointIndex += 1) {
    const offset = pointIndex * 3
    const x = level.positions[offset]
    const y = level.positions[offset + 1]
    const z = level.positions[offset + 2]
    const cellX = axisCell(x, bounds.min[0], bounds.max[0], divisions)
    const cellY = axisCell(y, bounds.min[1], bounds.max[1], divisions)
    const cellZ = axisCell(z, bounds.min[2], bounds.max[2], divisions)
    const id = `${cellX}:${cellY}:${cellZ}`
    let chunk = chunksById.get(id)
    if (chunk === undefined) {
      chunk = {
        id,
        sourceIndices: [],
        min: [x, y, z],
        max: [x, y, z],
      }
      chunksById.set(id, chunk)
    }
    chunk.sourceIndices.push(pointIndex)
    chunk.min[0] = Math.min(chunk.min[0], x)
    chunk.min[1] = Math.min(chunk.min[1], y)
    chunk.min[2] = Math.min(chunk.min[2], z)
    chunk.max[0] = Math.max(chunk.max[0], x)
    chunk.max[1] = Math.max(chunk.max[1], y)
    chunk.max[2] = Math.max(chunk.max[2], z)
  }

  return Array.from(chunksById.values(), (sourceChunk) => {
    const pointCount = sourceChunk.sourceIndices.length
    const positions = new Float32Array(pointCount * 3)
    const colors = level.colors ? new Uint8Array(pointCount * 3) : undefined
    const intensity = level.intensity ? new Float32Array(pointCount) : undefined

    for (let targetIndex = 0; targetIndex < pointCount; targetIndex += 1) {
      const sourceIndex = sourceChunk.sourceIndices[targetIndex]
      positions.set(level.positions.subarray(sourceIndex * 3, sourceIndex * 3 + 3), targetIndex * 3)
      if (colors && level.colors) {
        colors.set(level.colors.subarray(sourceIndex * 3, sourceIndex * 3 + 3), targetIndex * 3)
      }
      if (intensity && level.intensity) intensity[targetIndex] = level.intensity[sourceIndex]
    }

    return {
      id: sourceChunk.id,
      positions,
      colors,
      intensity,
      pointCount,
      bounds: { min: sourceChunk.min, max: sourceChunk.max },
    }
  })
}

export function sphereIntersectsChunk(
  center: { x: number; y: number; z: number },
  radius: number,
  chunk: PointCloudSpatialChunk,
): boolean {
  return distanceSquaredToChunk(center, chunk) <= radius * radius
}

export function distanceSquaredToChunk(
  center: { x: number; y: number; z: number },
  chunk: PointCloudSpatialChunk,
): number {
  let distanceSquared = 0
  const values = [center.x, center.y, center.z]
  for (let axis = 0; axis < 3; axis += 1) {
    const value = values[axis]
    const below = chunk.bounds.min[axis] - value
    const above = value - chunk.bounds.max[axis]
    if (below > 0) distanceSquared += below * below
    else if (above > 0) distanceSquared += above * above
  }
  return distanceSquared
}
