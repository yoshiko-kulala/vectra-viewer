import * as THREE from 'three'
import { PCDLoader } from 'three/examples/jsm/loaders/PCDLoader.js'
import type { PointCloudData } from '../../types/pointCloud'

type NumericAttribute = THREE.BufferAttribute | THREE.InterleavedBufferAttribute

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

function toFloat32Array(attribute: NumericAttribute): Float32Array {
  return new Float32Array(attribute.array as ArrayLike<number>)
}

function normalizeColorAttribute(attribute: NumericAttribute): Uint8Array {
  const source = attribute.array as ArrayLike<number>
  const normalized = new Uint8Array(source.length)

  for (let i = 0; i < source.length; i += 1) {
    const value = source[i]
    normalized[i] = value <= 1 ? Math.round(value * 255) : Math.round(value)
  }

  return normalized
}

export function toPointCloudData(points: THREE.Points): PointCloudData {
  const geometry = points.geometry
  const positionAttribute = geometry.getAttribute('position')

  if (!positionAttribute) {
    throw new Error('PCD parse succeeded but no position attribute was found.')
  }

  const positions = toFloat32Array(positionAttribute)
  const pointCount = positions.length / 3

  let colors: Uint8Array | undefined
  const colorAttribute = geometry.getAttribute('color')
  if (colorAttribute) {
    colors = normalizeColorAttribute(colorAttribute)
  }

  let intensity: Float32Array | undefined
  const intensityAttribute =
    geometry.getAttribute('intensity') ??
    geometry.getAttribute('Intensity') ??
    geometry.getAttribute('i')
  if (intensityAttribute) {
    intensity = toFloat32Array(intensityAttribute)
  }

  if (pointCount === 0) {
    throw new Error('PCD contains no points.')
  }

  return {
    positions,
    colors,
    intensity,
    pointCount,
    sourcePointCount: pointCount,
    sampled: false,
    sampleStep: 1,
    bounds: computeBounds(positions),
    attributes: {
      hasRGB: Boolean(colors && colors.length > 0),
      hasIntensity: Boolean(intensity && intensity.length > 0),
    },
  }
}

export async function loadPcdFromArrayBuffer(buffer: ArrayBuffer): Promise<PointCloudData> {
  try {
    const loader = new PCDLoader()
    const points = loader.parse(buffer)
    return toPointCloudData(points)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown PCD parse error'
    throw new Error(`Failed to load PCD: ${message}`)
  }
}
