import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import {
  createPointCloudObject,
  updatePointCloudObjectStyle,
} from '../../features/viewer/lib/createPointCloudObject'
import type { PointCloudData } from '../../types/pointCloud'

function createData(): PointCloudData {
  return {
    positions: new Float32Array([0, 0, 0, 1, 0, 0]),
    colors: new Uint8Array([255, 0, 0, 0, 255, 0]),
    intensity: new Float32Array([10, 20]),
    pointCount: 2,
    attributes: {
      hasRGB: true,
      hasIntensity: true,
    },
  }
}

describe('updatePointCloudObjectStyle', () => {
  it('updates material/colors without replacing geometry', () => {
    const data = createData()
    const points = createPointCloudObject(data, {
      mode: 'mono',
      pointSize: 0.05,
      monoColor: '#88ccff',
    })

    const geometryBefore = points.geometry
    const positionBefore = (geometryBefore as THREE.BufferGeometry).getAttribute('position')

    updatePointCloudObjectStyle(points, data, {
      mode: 'rgb',
      pointSize: 0.12,
      monoColor: '#ffffff',
    })

    expect(points.geometry).toBe(geometryBefore)
    const geometryAfter = points.geometry as THREE.BufferGeometry
    expect(geometryAfter.getAttribute('position')).toBe(positionBefore)
    expect(geometryAfter.getAttribute('color')).toBeDefined()

    const material = points.material as THREE.PointsMaterial
    expect(material.size).toBe(0.12)
    expect(material.vertexColors).toBe(true)
  })
})
