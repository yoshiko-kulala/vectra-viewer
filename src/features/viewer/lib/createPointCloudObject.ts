import * as THREE from 'three'
import type { PointCloudData } from '../../../types/pointCloud'

export function createPointCloudObject(data: PointCloudData): THREE.Points {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3))

  let material: THREE.PointsMaterial
  if (data.colors && data.attributes.hasRGB) {
    geometry.setAttribute('color', new THREE.Uint8BufferAttribute(data.colors, 3, true))
    material = new THREE.PointsMaterial({
      size: 0.04,
      vertexColors: true,
      sizeAttenuation: true,
    })
  } else {
    material = new THREE.PointsMaterial({
      size: 0.04,
      color: '#8ec5ff',
      sizeAttenuation: true,
    })
  }

  const points = new THREE.Points(geometry, material)
  points.name = 'loaded-point-cloud'
  return points
}
