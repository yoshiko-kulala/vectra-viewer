export type PointCloudLodLevel = {
  id: string
  positions: Float32Array
  colors?: Uint8Array
  intensity?: Float32Array
  pointCount: number
  sampled: boolean
  sampleStep: number
}

export type PointCloudData = {
  positions: Float32Array
  colors?: Uint8Array
  intensity?: Float32Array
  pointCount: number
  sourcePointCount?: number
  sampled?: boolean
  sampleStep?: number
  lodLevels?: PointCloudLodLevel[]
  bounds?: {
    min: [number, number, number]
    max: [number, number, number]
  }
  attributes: {
    hasRGB: boolean
    hasIntensity: boolean
  }
}
