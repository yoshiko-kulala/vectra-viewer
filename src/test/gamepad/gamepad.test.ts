import { describe, expect, it } from 'vitest'
import {
  DEFAULT_GAMEPAD_MAPPING,
  readGamepadFlightInput,
  sanitizeGamepadMapping,
} from '../../features/gamepad/gamepad'

function button(value: number, pressed = value > 0.5): GamepadButton {
  return { value, pressed, touched: pressed }
}

describe('readGamepadFlightInput', () => {
  it('applies default axes, inversion, deadzone and boost', () => {
    const input = readGamepadFlightInput(
      {
        axes: [0.56, -1, 0.56, 0.12],
        buttons: [button(1), button(0), button(0), button(0), button(1), button(0)],
      },
      DEFAULT_GAMEPAD_MAPPING,
    )

    expect(input.move).toBe(1)
    expect(input.strafe).toBeCloseTo(0.5)
    expect(input.yaw).toBeCloseTo(-0.5)
    expect(input.pitch).toBe(0)
    expect(input.roll).toBe(1)
    expect(input.boost).toBe(true)
    expect(input.active).toBe(true)
  })

  it('returns neutral input without a selected controller', () => {
    expect(readGamepadFlightInput(null, DEFAULT_GAMEPAD_MAPPING)).toEqual({
      move: 0,
      strafe: 0,
      yaw: 0,
      pitch: 0,
      roll: 0,
      boost: false,
      active: false,
    })
  })
})

describe('sanitizeGamepadMapping', () => {
  it('falls back for invalid persisted values', () => {
    expect(sanitizeGamepadMapping({ moveAxis: -1, deadzone: 2 }).moveAxis).toBe(1)
    expect(sanitizeGamepadMapping({ moveAxis: -1, deadzone: 2 }).deadzone).toBe(0.12)
  })
})
