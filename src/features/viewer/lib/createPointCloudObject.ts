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

export function createPointCloudObject(
  data: PointCloudData,
  options: CreatePointCloudOptions,
): THREE.Points {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3))

  let material: THREE.PointsMaterial

  if (options.mode === 'rgb' && data.colors && data.attributes.hasRGB) {
    geometry.setAttribute('color', new THREE.Uint8BufferAttribute(data.colors, 3, true))
    material = new THREE.PointsMaterial({
      size: options.pointSize,
      vertexColors: true,
      sizeAttenuation: true,
    })
  } else if (options.mode === 'intensity' && data.intensity && data.attributes.hasIntensity) {
    const intensityColors = createIntensityColors(data.intensity)
    geometry.setAttribute('color', new THREE.Uint8BufferAttribute(intensityColors, 3, true))
    material = new THREE.PointsMaterial({
      size: options.pointSize,
      vertexColors: true,
      sizeAttenuation: true,
    })
  } else {
    material = new THREE.PointsMaterial({
      size: options.pointSize,
      color: options.monoColor,
      sizeAttenuation: true,
    })
  }

  const points = new THREE.Points(geometry, material)
  points.name = 'loaded-point-cloud'
  return points
}
