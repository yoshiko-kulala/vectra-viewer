import type { PointCloudData, PointCloudLodLevel } from '../../types/pointCloud'
import { buildSpatialChunks } from '../viewer/lib/spatialChunks'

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

type ParseLasOptions = {
  maxPoints?: number
}

type SampledLevel = {
  positions: Float32Array
  intensity: Float32Array
  colors?: Uint8Array
  pointCount: number
  sampled: boolean
  sampleStep: number
}

export const DEFAULT_MAX_RENDER_POINTS = 800_000
export const DEFAULT_MEDIUM_LOD_MULTIPLIER = 2
export const DEFAULT_FINE_LOD_MULTIPLIER = 4

function readSignature(view: DataView): string {
  return String.fromCharCode(view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3))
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

function normalizeColor(value: number, from16Bit: boolean): number {
  if (from16Bit) {
    return Math.min(255, Math.floor(value / 256))
  }
  return Math.min(255, Math.round(value))
}

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function reservoirSampleRange(totalCount: number, targetCount: number, seed: number): Uint32Array {
  if (targetCount >= totalCount) {
    const all = new Uint32Array(totalCount)
    for (let i = 0; i < totalCount; i += 1) {
      all[i] = i
    }
    return all
  }

  const rand = createMulberry32(seed)
  const reservoir = new Uint32Array(targetCount)

  for (let i = 0; i < targetCount; i += 1) {
    reservoir[i] = i
  }

  for (let i = targetCount; i < totalCount; i += 1) {
    const j = Math.floor(rand() * (i + 1))
    if (j < targetCount) {
      reservoir[j] = i
    }
  }

  reservoir.sort()
  return reservoir
}

function reservoirSampleFromArray(
  values: Uint32Array,
  targetCount: number,
  seed: number,
): Uint32Array {
  if (targetCount >= values.length) {
    return values.slice()
  }

  const rand = createMulberry32(seed)
  const reservoir = new Uint32Array(targetCount)

  for (let i = 0; i < targetCount; i += 1) {
    reservoir[i] = values[i]
  }

  for (let i = targetCount; i < values.length; i += 1) {
    const j = Math.floor(rand() * (i + 1))
    if (j < targetCount) {
      reservoir[j] = values[i]
    }
  }

  reservoir.sort()
  return reservoir
}

function buildSampledLevel(
  view: DataView,
  bufferByteLength: number,
  header: LasHeader,
  rgbOffset: number | null,
  sourceIndices: Uint32Array,
): SampledLevel {
  const pointCount = sourceIndices.length
  const positions = new Float32Array(pointCount * 3)
  const intensity = new Float32Array(pointCount)

  const rawColors = rgbOffset === null ? null : new Uint16Array(pointCount * 3)
  let has16BitColor = false

  let written = 0

  for (let i = 0; i < sourceIndices.length; i += 1) {
    const sourceIndex = sourceIndices[i]
    const base = header.pointDataOffset + sourceIndex * header.pointRecordLength
    if (base + header.pointRecordLength > bufferByteLength) {
      continue
    }

    const x = view.getInt32(base, true) * header.scaleX + header.offsetX
    const y = view.getInt32(base + 4, true) * header.scaleY + header.offsetY
    const z = view.getInt32(base + 8, true) * header.scaleZ + header.offsetZ

    positions[written * 3] = x
    positions[written * 3 + 1] = y
    positions[written * 3 + 2] = z

    intensity[written] = view.getUint16(base + 12, true)

    if (rawColors && rgbOffset !== null) {
      const r = view.getUint16(base + rgbOffset, true)
      const g = view.getUint16(base + rgbOffset + 2, true)
      const b = view.getUint16(base + rgbOffset + 4, true)

      rawColors[written * 3] = r
      rawColors[written * 3 + 1] = g
      rawColors[written * 3 + 2] = b

      if (r > 255 || g > 255 || b > 255) {
        has16BitColor = true
      }
    }

    written += 1
  }

  if (written === 0) {
    throw new Error('LAS contains no readable points.')
  }

  const effectivePositions = written === pointCount ? positions : positions.slice(0, written * 3)
  const effectiveIntensity = written === pointCount ? intensity : intensity.slice(0, written)

  let colors: Uint8Array | undefined
  if (rawColors) {
    const effectiveRawColors = written === pointCount ? rawColors : rawColors.slice(0, written * 3)
    colors = new Uint8Array(effectiveRawColors.length)
    for (let i = 0; i < effectiveRawColors.length; i += 1) {
      colors[i] = normalizeColor(effectiveRawColors[i], has16BitColor)
    }
  }

  const approximateSampleStep = Math.max(1, Math.round(header.pointCount / written))

  return {
    positions: effectivePositions,
    intensity: effectiveIntensity,
    colors,
    pointCount: written,
    sampled: written < header.pointCount,
    sampleStep: approximateSampleStep,
  }
}

function toLodLevel(id: string, level: SampledLevel): PointCloudLodLevel {
  return {
    id,
    positions: level.positions,
    colors: level.colors,
    intensity: level.intensity,
    pointCount: level.pointCount,
    sampled: level.sampled,
    sampleStep: level.sampleStep,
  }
}

export function parseLasToPointCloudData(
  buffer: ArrayBuffer,
  options: ParseLasOptions = {},
): PointCloudData {
  const header = parseHeader(buffer)
  const view = new DataView(buffer)
  const rgbOffset = getRgbOffset(header.pointFormat)

  const coarseTarget = Math.max(
    1,
    Math.min(header.pointCount, options.maxPoints ?? DEFAULT_MAX_RENDER_POINTS),
  )
  const mediumTarget = Math.max(
    coarseTarget,
    Math.min(header.pointCount, coarseTarget * DEFAULT_MEDIUM_LOD_MULTIPLIER),
  )
  const fineTarget = Math.max(
    mediumTarget,
    Math.min(header.pointCount, coarseTarget * DEFAULT_FINE_LOD_MULTIPLIER),
  )

  const fineIndices = reservoirSampleRange(header.pointCount, fineTarget, 0x9e3779b9)
  const mediumIndices =
    mediumTarget < fineTarget
      ? reservoirSampleFromArray(fineIndices, mediumTarget, 0x85ebca6b)
      : fineIndices
  const coarseIndices =
    coarseTarget < mediumIndices.length
      ? reservoirSampleFromArray(mediumIndices, coarseTarget, 0xc2b2ae35)
      : mediumIndices

  const coarseLevel = buildSampledLevel(view, buffer.byteLength, header, rgbOffset, coarseIndices)
  const mediumLevel =
    mediumIndices.length > coarseIndices.length
      ? buildSampledLevel(view, buffer.byteLength, header, rgbOffset, mediumIndices)
      : coarseLevel
  const fineLevel =
    fineIndices.length > mediumIndices.length
      ? buildSampledLevel(view, buffer.byteLength, header, rgbOffset, fineIndices)
      : mediumLevel

  const lodLevels: PointCloudLodLevel[] = []
  lodLevels.push(toLodLevel('coarse', coarseLevel))
  if (mediumLevel.pointCount > coarseLevel.pointCount) {
    lodLevels.push(toLodLevel('medium', mediumLevel))
  }
  if (fineLevel.pointCount > mediumLevel.pointCount) {
    lodLevels.push(toLodLevel('fine', fineLevel))
  }

  const referenceLevel = lodLevels[lodLevels.length - 1]
  const bounds = computeBounds(referenceLevel.positions)

  return {
    positions: coarseLevel.positions,
    colors: coarseLevel.colors,
    intensity: coarseLevel.intensity,
    pointCount: coarseLevel.pointCount,
    sourcePointCount: header.pointCount,
    sampled: coarseLevel.sampled,
    sampleStep: coarseLevel.sampleStep,
    lodLevels,
    spatialChunks: bounds ? buildSpatialChunks(referenceLevel, bounds) : undefined,
    bounds,
    attributes: {
      hasRGB: Boolean(referenceLevel.colors && referenceLevel.colors.length > 0),
      hasIntensity: Boolean(referenceLevel.intensity && referenceLevel.intensity.length > 0),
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
  if (buffer.byteLength < 4) {
    throw new Error(`Sample LAS at ${url} is empty or invalid.`)
  }

  const signature = String.fromCharCode(
    new Uint8Array(buffer, 0, 1)[0],
    new Uint8Array(buffer, 1, 1)[0],
    new Uint8Array(buffer, 2, 1)[0],
    new Uint8Array(buffer, 3, 1)[0],
  )

  if (signature !== 'LASF') {
    throw new Error(
      `Sample LAS at ${url} is not a LAS binary. ` +
        'If the file is missing, Vite may return index.html. Place the LAS file under public/sample-data/.',
    )
  }

  return loadLasFromArrayBuffer(buffer)
}
