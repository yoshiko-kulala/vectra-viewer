import { LASLoader } from '@loaders.gl/las'
import type { PointCloudData } from '../../types/pointCloud'

type NumericArrayLike = ArrayLike<number>

type MeshAttribute = {
  value: NumericArrayLike
  size?: number
}

type LASMeshLike = {
  attributes?: Record<string, MeshAttribute | undefined>
}

function computeBounds(positions: Float32Array): PointCloudData['bounds'] {
  if (positions.length < 3) {
    return undefined
  }

  let minX = positions[0]
  let minY = positions[1]
  let minZ = positions[2]
  let maxX = positions[0]
  let maxY = positions[1]
  let maxZ = positions[2]

  for (let i = 3; i < positions.length; i += 3) {
    const x = positions[i]
    const y = positions[i + 1]
    const z = positions[i + 2]

    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    minZ = Math.min(minZ, z)
    maxX = Math.max(maxX, x)
    maxY = Math.max(maxY, y)
    maxZ = Math.max(maxZ, z)
  }

  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
  }
}

function toFloat32Array(source: NumericArrayLike): Float32Array {
  return new Float32Array(source)
}

function toRgbArrayFromColor0(source: NumericArrayLike): Uint8Array {
  const pointCount = Math.floor(source.length / 4)
  const result = new Uint8Array(pointCount * 3)

  for (let i = 0; i < pointCount; i += 1) {
    result[i * 3] = Math.round(source[i * 4])
    result[i * 3 + 1] = Math.round(source[i * 4 + 1])
    result[i * 3 + 2] = Math.round(source[i * 4 + 2])
  }

  return result
}

export function toPointCloudDataFromLasMesh(mesh: LASMeshLike): PointCloudData {
  const positionAttribute = mesh.attributes?.POSITION
  if (!positionAttribute?.value) {
    throw new Error('LAS parse succeeded but no POSITION attribute was found.')
  }

  const positions = toFloat32Array(positionAttribute.value)
  const pointCount = positions.length / 3
  if (pointCount === 0) {
    throw new Error('LAS contains no points.')
  }

  const colorAttribute = mesh.attributes?.COLOR_0
  const colors = colorAttribute?.value ? toRgbArrayFromColor0(colorAttribute.value) : undefined

  const intensityAttribute = mesh.attributes?.intensity
  const intensity = intensityAttribute?.value ? toFloat32Array(intensityAttribute.value) : undefined

  return {
    positions,
    colors,
    intensity,
    pointCount,
    bounds: computeBounds(positions),
    attributes: {
      hasRGB: Boolean(colors && colors.length > 0),
      hasIntensity: Boolean(intensity && intensity.length > 0),
    },
  }
}

export async function loadLasFromArrayBuffer(buffer: ArrayBuffer): Promise<PointCloudData> {
  try {
    const mesh = await LASLoader.parse(buffer, {
      las: {
        colorDepth: 'auto',
      },
    })

    return toPointCloudDataFromLasMesh(mesh)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown LAS parse error'
    throw new Error(`Failed to load LAS: ${message}`)
  }
}

export async function loadLasFromUrl(url: string): Promise<PointCloudData> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Sample LAS was not found at ${url}. Place a local LAS file there.`)
  }

  const buffer = await response.arrayBuffer()
  return loadLasFromArrayBuffer(buffer)
}
