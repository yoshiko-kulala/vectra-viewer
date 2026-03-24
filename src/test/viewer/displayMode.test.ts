import { describe, expect, it } from 'vitest'
import { getModeAvailability, resolveDisplayMode } from '../../features/viewer/lib/displayMode'
import type { PointCloudData } from '../../types/pointCloud'

function makeData(hasRGB: boolean, hasIntensity: boolean): PointCloudData {
  return {
    positions: new Float32Array([0, 0, 0]),
    pointCount: 1,
    sourcePointCount: 1,
    sampled: false,
    sampleStep: 1,
    attributes: {
      hasRGB,
      hasIntensity,
    },
  }
}

describe('getModeAvailability', () => {
  it('returns only mono when no data', () => {
    expect(getModeAvailability(null)).toEqual({ mono: true, rgb: false, intensity: false })
  })

  it('enables rgb/intensity based on attributes', () => {
    expect(getModeAvailability(makeData(true, false))).toEqual({
      mono: true,
      rgb: true,
      intensity: false,
    })

    expect(getModeAvailability(makeData(false, true))).toEqual({
      mono: true,
      rgb: false,
      intensity: true,
    })
  })
})

describe('resolveDisplayMode', () => {
  it('keeps preferred mode when available', () => {
    expect(resolveDisplayMode(makeData(true, true), 'rgb')).toBe('rgb')
    expect(resolveDisplayMode(makeData(true, true), 'intensity')).toBe('intensity')
  })

  it('falls back to mono when preferred mode is unavailable', () => {
    expect(resolveDisplayMode(makeData(false, false), 'rgb')).toBe('mono')
    expect(resolveDisplayMode(makeData(false, false), 'intensity')).toBe('mono')
  })
})
