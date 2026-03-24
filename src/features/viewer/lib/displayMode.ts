import type { PointCloudData } from '../../../types/pointCloud'

export type DisplayMode = 'mono' | 'rgb' | 'intensity'

export type ModeAvailability = {
  mono: boolean
  rgb: boolean
  intensity: boolean
}

export function getModeAvailability(data: PointCloudData | null): ModeAvailability {
  if (!data) {
    return {
      mono: true,
      rgb: false,
      intensity: false,
    }
  }

  return {
    mono: true,
    rgb: data.attributes.hasRGB,
    intensity: data.attributes.hasIntensity,
  }
}

export function resolveDisplayMode(data: PointCloudData | null, preferred: DisplayMode): DisplayMode {
  const available = getModeAvailability(data)

  if (preferred === 'rgb' && available.rgb) {
    return 'rgb'
  }

  if (preferred === 'intensity' && available.intensity) {
    return 'intensity'
  }

  return 'mono'
}
