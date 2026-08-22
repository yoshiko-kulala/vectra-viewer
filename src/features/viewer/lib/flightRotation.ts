import * as THREE from 'three'

const LOCAL_Y_AXIS = new THREE.Vector3(0, 1, 0)
const LOCAL_X_AXIS = new THREE.Vector3(1, 0, 0)
const LOCAL_Z_AXIS = new THREE.Vector3(0, 0, 1)
const yawDelta = new THREE.Quaternion()
const pitchDelta = new THREE.Quaternion()
const rollDelta = new THREE.Quaternion()

export function applyLocalFlightRotation(
  orientation: THREE.Quaternion,
  yawRadians: number,
  pitchRadians: number,
  rollRadians = 0,
): void {
  yawDelta.setFromAxisAngle(LOCAL_Y_AXIS, yawRadians)
  pitchDelta.setFromAxisAngle(LOCAL_X_AXIS, pitchRadians)
  rollDelta.setFromAxisAngle(LOCAL_Z_AXIS, rollRadians)
  orientation.multiply(yawDelta).multiply(pitchDelta).multiply(rollDelta).normalize()
}
