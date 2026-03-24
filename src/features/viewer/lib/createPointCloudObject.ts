import * as THREE from 'three'
import type { PointCloudData } from '../../../types/pointCloud'
import type { DisplayMode } from './displayMode'

type CreatePointCloudOptions = {
  mode: DisplayMode
  pointSize: number
  monoColor: string
}

function createIntensityColors(intensity: Float32Array): Uint8Array {
  let min = Number.POSITIVE_INFINITY
  let max = Number.NEGATIVE_INFINITY

  for (let i = 0; i < intensity.length; i += 1) {
    min = Math.min(min, intensity[i])
    max = Math.max(max, intensity[i])
  }

  const range = Math.max(max - min, 1e-6)
  const colors = new Uint8Array(intensity.length * 3)

  for (let i = 0; i < intensity.length; i += 1) {
    const t = (intensity[i] - min) / range
    const r = Math.round(40 + 215 * t)
    const g = Math.round(120 + 100 * (1 - Math.abs(t - 0.5) * 2))
    const b = Math.round(255 - 200 * t)

    colors[i * 3] = r
    colors[i * 3 + 1] = g
    colors[i * 3 + 2] = b
  }

  return colors
}

function buildPointMaterial(data: PointCloudData, options: CreatePointCloudOptions): THREE.PointsMaterial {
  const usesVertexColor =
    (options.mode === 'rgb' && data.colors && data.attributes.hasRGB) ||
    (options.mode === 'intensity' && data.intensity && data.attributes.hasIntensity)

  if (usesVertexColor) {
    return new THREE.PointsMaterial({
      size: options.pointSize,
      vertexColors: true,
      sizeAttenuation: true,
    })
  }

  return new THREE.PointsMaterial({
    size: options.pointSize,
    color: options.monoColor,
    sizeAttenuation: true,
  })
}

function applyColorAttribute(
  geometry: THREE.BufferGeometry,
  data: PointCloudData,
  options: CreatePointCloudOptions,
): void {
  if (options.mode === 'rgb' && data.colors && data.attributes.hasRGB) {
    geometry.setAttribute('color', new THREE.Uint8BufferAttribute(data.colors, 3, true))
    return
  }

  if (options.mode === 'intensity' && data.intensity && data.attributes.hasIntensity) {
    const intensityColors = createIntensityColors(data.intensity)
    geometry.setAttribute('color', new THREE.Uint8BufferAttribute(intensityColors, 3, true))
    return
  }

  geometry.deleteAttribute('color')
}

export function createPointCloudObject(
  data: PointCloudData,
  options: CreatePointCloudOptions,
): THREE.Points {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3))
  applyColorAttribute(geometry, data, options)

  const material = buildPointMaterial(data, options)
  const points = new THREE.Points(geometry, material)
  points.name = 'loaded-point-cloud'
  return points
}

export function updatePointCloudObjectStyle(
  points: THREE.Points,
  data: PointCloudData,
  options: CreatePointCloudOptions,
): void {
  const geometry = points.geometry
  if (geometry instanceof THREE.BufferGeometry === false) {
    return
  }

  applyColorAttribute(geometry, data, options)

  const previousMaterial = points.material
  if (Array.isArray(previousMaterial)) {
    previousMaterial.forEach((material) => material.dispose())
  } else {
    previousMaterial.dispose()
  }

  points.material = buildPointMaterial(data, options)
}
