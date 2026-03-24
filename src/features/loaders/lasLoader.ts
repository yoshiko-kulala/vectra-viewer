import type { PointCloudData } from '../../types/pointCloud'

type LasHeader = {
  versionMajor: number
  versionMinor: number
  pointDataOffset: number
  pointFormat: number
  pointRecordLength: number
  pointCount: number
  scaleX: number
  scaleY: number
  scaleZ: number
  offsetX: number
  offsetY: number
  offsetZ: number
}

function readSignature(view: DataView): string {
  return String.fromCharCode(
    view.getUint8(0),
    view.getUint8(1),
    view.getUint8(2),
    view.getUint8(3),
  )
}

function computePointCount(view: DataView, versionMinor: number): number {
  const legacyCount = view.getUint32(107, true)
  if (versionMinor < 4) {
    return legacyCount
  }

  const extendedCount = Number(view.getBigUint64(247, true))
  if (Number.isFinite(extendedCount) && extendedCount > 0) {
    return extendedCount
  }

  return legacyCount
}

function parseHeader(buffer: ArrayBuffer): LasHeader {
  const view = new DataView(buffer)

  if (readSignature(view) !== 'LASF') {
    throw new Error('Invalid LAS signature.')
  }

  const versionMajor = view.getUint8(24)
  const versionMinor = view.getUint8(25)
  if (versionMajor !== 1 || versionMinor > 4) {
    throw new Error(`Unsupported LAS version ${versionMajor}.${versionMinor}.`) 
  }

  const pointFormatRaw = view.getUint8(104)
  if ((pointFormatRaw & 0x80) !== 0) {
    throw new Error('LAZ (compressed LAS) is not supported in this viewer.')
  }

  const pointFormat = pointFormatRaw & 0x3f
  const supportedFormats = new Set([0, 1, 2, 3, 6, 7, 8])
  if (!supportedFormats.has(pointFormat)) {
    throw new Error(`Unsupported point format ${pointFormat}.`) 
  }

  const pointRecordLength = view.getUint16(105, true)
  const pointDataOffset = view.getUint32(96, true)
  const scaleX = view.getFloat64(131, true)
  const scaleY = view.getFloat64(139, true)
  const scaleZ = view.getFloat64(147, true)
  const offsetX = view.getFloat64(155, true)
  const offsetY = view.getFloat64(163, true)
  const offsetZ = view.getFloat64(171, true)

  let pointCount = computePointCount(view, versionMinor)
  if (pointCount === 0) {
    pointCount = Math.floor((buffer.byteLength - pointDataOffset) / pointRecordLength)
  }

  if (!Number.isFinite(pointCount) || pointCount <= 0) {
    throw new Error('LAS contains no points.')
  }

  return {
    versionMajor,
    versionMinor,
    pointDataOffset,
    pointFormat,
    pointRecordLength,
    pointCount,
    scaleX,
    scaleY,
    scaleZ,
    offsetX,
    offsetY,
    offsetZ,
  }
}

function getRgbOffset(pointFormat: number): number | null {
  if (pointFormat === 2) {
    return 20
  }
  if (pointFormat === 3) {
    return 28
  }
  if (pointFormat === 7 || pointFormat === 8) {
    return 30
  }
  return null
}

function computeBounds(positions: Float32Array): PointCloudData['bounds'] {
  if (positions.length < 3) {
    return undefined
  }

  let minX = positions[0]
  let minY = positions[1]
  let minZ = positions[2]
  let maxX = positions[0]
  let maxY = positions[1]
  let maxZ = positions[2]

  for (let i = 3; i < positions.length; i += 3) {
    const x = positions[i]
    const y = positions[i + 1]
    const z = positions[i + 2]

    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    minZ = Math.min(minZ, z)
    maxX = Math.max(maxX, x)
    maxY = Math.max(maxY, y)
    maxZ = Math.max(maxZ, z)
  }

  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
  }
}

export function parseLasToPointCloudData(buffer: ArrayBuffer): PointCloudData {
  const header = parseHeader(buffer)
  const view = new DataView(buffer)

  const positions = new Float32Array(header.pointCount * 3)
  const intensity = new Float32Array(header.pointCount)

  const rgbOffset = getRgbOffset(header.pointFormat)
  const rawColors = rgbOffset === null ? null : new Uint16Array(header.pointCount * 3)
  let has16BitColor = false

  for (let i = 0; i < header.pointCount; i += 1) {
    const base = header.pointDataOffset + i * header.pointRecordLength

    const x = view.getInt32(base, true) * header.scaleX + header.offsetX
    const y = view.getInt32(base + 4, true) * header.scaleY + header.offsetY
    const z = view.getInt32(base + 8, true) * header.scaleZ + header.offsetZ

    positions[i * 3] = x
    positions[i * 3 + 1] = y
    positions[i * 3 + 2] = z

    intensity[i] = view.getUint16(base + 12, true)

    if (rawColors && rgbOffset !== null) {
      const r = view.getUint16(base + rgbOffset, true)
      const g = view.getUint16(base + rgbOffset + 2, true)
      const b = view.getUint16(base + rgbOffset + 4, true)

      rawColors[i * 3] = r
      rawColors[i * 3 + 1] = g
      rawColors[i * 3 + 2] = b

      if (r > 255 || g > 255 || b > 255) {
        has16BitColor = true
      }
    }
  }

  let colors: Uint8Array | undefined
  if (rawColors) {
    colors = new Uint8Array(rawColors.length)
    for (let i = 0; i < rawColors.length; i += 1) {
      colors[i] = has16BitColor
        ? Math.min(255, Math.floor(rawColors[i] / 256))
        : Math.min(255, Math.round(rawColors[i]))
    }
  }

  return {
    positions,
    colors,
    intensity,
    pointCount: header.pointCount,
    bounds: computeBounds(positions),
    attributes: {
      hasRGB: Boolean(colors && colors.length > 0),
      hasIntensity: intensity.length > 0,
    },
  }
}

export async function loadLasFromArrayBuffer(buffer: ArrayBuffer): Promise<PointCloudData> {
  try {
    return parseLasToPointCloudData(buffer)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown LAS parse error'
    throw new Error(`Failed to load LAS: ${message}`)
  }
}

export async function loadLasFromUrl(url: string): Promise<PointCloudData> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Sample LAS was not found at ${url}. Place a local LAS file there.`)
  }

  const buffer = await response.arrayBuffer()
  return loadLasFromArrayBuffer(buffer)
}
