export type GamepadMapping = {
  moveAxis: number
  strafeAxis: number
  yawAxis: number
  pitchAxis: number
  rollLeftButton: number
  rollRightButton: number
  boostButton: number
  invertMove: boolean
  invertStrafe: boolean
  invertYaw: boolean
  invertPitch: boolean
  deadzone: number
}

export type GamepadFlightInput = {
  move: number
  strafe: number
  yaw: number
  pitch: number
  roll: number
  boost: boolean
  active: boolean
}

export const DEFAULT_GAMEPAD_MAPPING: GamepadMapping = {
  moveAxis: 1,
  strafeAxis: 0,
  yawAxis: 2,
  pitchAxis: 3,
  rollLeftButton: 4,
  rollRightButton: 5,
  boostButton: 0,
  invertMove: true,
  invertStrafe: false,
  invertYaw: true,
  invertPitch: false,
  deadzone: 0.12,
}

function normalizeAxis(value: number | undefined, invert: boolean, deadzone: number): number {
  if (value === undefined || Number.isFinite(value) === false) return 0
  const magnitude = Math.abs(value)
  if (magnitude <= deadzone) return 0
  const normalized = Math.min(1, (magnitude - deadzone) / Math.max(1e-6, 1 - deadzone))
  return Math.sign(value) * normalized * (invert ? -1 : 1)
}

export function sanitizeGamepadMapping(value: unknown): GamepadMapping {
  if (typeof value !== 'object' || value === null) return DEFAULT_GAMEPAD_MAPPING
  const input = value as Partial<GamepadMapping>
  const index = (candidate: unknown, fallback: number) =>
    Number.isInteger(candidate) && Number(candidate) >= 0 ? Number(candidate) : fallback
  return {
    moveAxis: index(input.moveAxis, DEFAULT_GAMEPAD_MAPPING.moveAxis),
    strafeAxis: index(input.strafeAxis, DEFAULT_GAMEPAD_MAPPING.strafeAxis),
    yawAxis: index(input.yawAxis, DEFAULT_GAMEPAD_MAPPING.yawAxis),
    pitchAxis: index(input.pitchAxis, DEFAULT_GAMEPAD_MAPPING.pitchAxis),
    rollLeftButton: index(input.rollLeftButton, DEFAULT_GAMEPAD_MAPPING.rollLeftButton),
    rollRightButton: index(input.rollRightButton, DEFAULT_GAMEPAD_MAPPING.rollRightButton),
    boostButton: index(input.boostButton, DEFAULT_GAMEPAD_MAPPING.boostButton),
    invertMove: input.invertMove ?? DEFAULT_GAMEPAD_MAPPING.invertMove,
    invertStrafe: input.invertStrafe ?? DEFAULT_GAMEPAD_MAPPING.invertStrafe,
    invertYaw: input.invertYaw ?? DEFAULT_GAMEPAD_MAPPING.invertYaw,
    invertPitch: input.invertPitch ?? DEFAULT_GAMEPAD_MAPPING.invertPitch,
    deadzone:
      typeof input.deadzone === 'number' && input.deadzone >= 0 && input.deadzone <= 0.5
        ? input.deadzone
        : DEFAULT_GAMEPAD_MAPPING.deadzone,
  }
}

export function readGamepadFlightInput(
  gamepad: Pick<Gamepad, 'axes' | 'buttons'> | null,
  mapping: GamepadMapping,
): GamepadFlightInput {
  if (gamepad === null) {
    return { move: 0, strafe: 0, yaw: 0, pitch: 0, roll: 0, boost: false, active: false }
  }
  const move = normalizeAxis(gamepad.axes[mapping.moveAxis], mapping.invertMove, mapping.deadzone)
  const strafe = normalizeAxis(
    gamepad.axes[mapping.strafeAxis],
    mapping.invertStrafe,
    mapping.deadzone,
  )
  const yaw = normalizeAxis(gamepad.axes[mapping.yawAxis], mapping.invertYaw, mapping.deadzone)
  const pitch = normalizeAxis(
    gamepad.axes[mapping.pitchAxis],
    mapping.invertPitch,
    mapping.deadzone,
  )
  const buttonValue = (buttonIndex: number) => {
    const button = gamepad.buttons[buttonIndex]
    return button?.pressed === true ? 1 : (button?.value ?? 0)
  }
  const roll = Math.max(
    -1,
    Math.min(1, buttonValue(mapping.rollLeftButton) - buttonValue(mapping.rollRightButton)),
  )
  const boostButton = gamepad.buttons[mapping.boostButton]
  const boost = boostButton?.pressed === true || (boostButton?.value ?? 0) > 0.5
  return {
    move,
    strafe,
    yaw,
    pitch,
    roll,
    boost,
    active:
      Math.abs(move) > 0 ||
      Math.abs(strafe) > 0 ||
      Math.abs(yaw) > 0 ||
      Math.abs(pitch) > 0 ||
      Math.abs(roll) > 0 ||
      boost,
  }
}
