import { describe, expect, it } from 'vitest'
import { toPointCloudDataFromLasMesh } from '../../features/loaders/lasLoader'

describe('toPointCloudDataFromLasMesh', () => {
  it('converts POSITION/COLOR_0/intensity attributes to internal point cloud format', () => {
    const mesh = {
      attributes: {
        POSITION: { value: new Float32Array([0, 0, 0, 1, 2, 3]) },
        COLOR_0: { value: new Uint8Array([10, 20, 30, 255, 40, 50, 60, 255]) },
        intensity: { value: new Uint16Array([100, 200]) },
      },
    }

    const data = toPointCloudDataFromLasMesh(mesh)

    expect(data.pointCount).toBe(2)
    expect(Array.from(data.positions)).toEqual([0, 0, 0, 1, 2, 3])
    expect(Array.from(data.colors ?? [])).toEqual([10, 20, 30, 40, 50, 60])
    expect(Array.from(data.intensity ?? [])).toEqual([100, 200])
    expect(data.attributes.hasRGB).toBe(true)
    expect(data.attributes.hasIntensity).toBe(true)
  })
})
