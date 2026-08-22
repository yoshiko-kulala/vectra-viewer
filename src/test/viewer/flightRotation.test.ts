import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { applyLocalFlightRotation } from '../../features/viewer/lib/flightRotation'

describe('applyLocalFlightRotation', () => {
  it('rotates continuously through repeated full pitch rotations without a jump', () => {
    const orientation = new THREE.Quaternion()
    let previous = orientation.clone()
    const step = Math.PI / 90

    for (let index = 0; index < 720; index += 1) {
      applyLocalFlightRotation(orientation, 0, step)
      expect(Math.abs(previous.dot(orientation))).toBeGreaterThan(0.999)
      previous = orientation.clone()
    }

    expect(orientation.angleTo(new THREE.Quaternion())).toBeLessThan(1e-6)
  })

  it('keeps the quaternion normalized while combining yaw and pitch', () => {
    const orientation = new THREE.Quaternion()
    for (let index = 0; index < 10_000; index += 1) {
      applyLocalFlightRotation(orientation, 0.003, -0.004, 0.005)
    }
    expect(orientation.length()).toBeCloseTo(1, 10)
  })
})
