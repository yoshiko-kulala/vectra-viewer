import type { PointCloudData, PointCloudLodLevel } from '../../types/pointCloud'
import {
  DEFAULT_FINE_LOD_MULTIPLIER,
  DEFAULT_MAX_RENDER_POINTS,
  DEFAULT_MEDIUM_LOD_MULTIPLIER,
} from './lasLoader'
import { buildSpatialChunks } from '../viewer/lib/spatialChunks'

type PlyScalarType = 'char' | 'uchar' | 'short' | 'ushort' | 'int' | 'uint' | 'float' | 'double'

type PlyProperty = {
  name: string
  type: PlyScalarType
  offset: number
}

type PlyHeader = {
  dataOffset: number
  pointCount: number
  recordLength: number
  properties: PlyProperty[]
}

type PlyLoadOptions = {
  maxPoints?: number
  onProgress?: (progress: number) => void
}

type ParsedPoints = {
  positions: Float32Array
  colors?: Uint8Array
  intensity?: Float32Array
  pointCount: number
}

const HEADER_READ_BYTES = 1024 * 1024
const MAX_SPARSE_SEGMENTS = 1024
const POINTS_PER_SEGMENT = 4096

const TYPE_ALIASES: Record<string, PlyScalarType> = {
  char: 'char',
  int8: 'char',
  uchar: 'uchar',
  uint8: 'uchar',
  short: 'short',
  int16: 'short',
  ushort: 'ushort',
  uint16: 'ushort',
  int: 'int',
  int32: 'int',
  uint: 'uint',
  uint32: 'uint',
  float: 'float',
  float32: 'float',
  double: 'double',
  float64: 'double',
}

const TYPE_SIZES: Record<PlyScalarType, number> = {
  char: 1,
  uchar: 1,
  short: 2,
  ushort: 2,
  int: 4,
  uint: 4,
  float: 4,
  double: 8,
}

function findHeaderEnd(bytes: Uint8Array): number {
  const text = new TextDecoder('ascii').decode(bytes)
  const markerIndex = text.indexOf('end_header')
  if (markerIndex < 0) {
    throw new Error('PLY header is missing end_header or is larger than 1 MiB.')
  }

  const lineEnd = text.indexOf('\n', markerIndex)
  return lineEnd < 0 ? markerIndex + 'end_header'.length : lineEnd + 1
}

function parseHeader(bytes: Uint8Array): PlyHeader {
  const dataOffset = findHeaderEnd(bytes)
  const headerText = new TextDecoder('ascii').decode(bytes.subarray(0, dataOffset))
  const lines = headerText.split(/\r?\n/)

  if (lines[0]?.trim() !== 'ply') {
    throw new Error('Invalid PLY signature.')
  }
  if (lines.some((line) => line.trim() === 'format binary_little_endian 1.0') === false) {
    throw new Error('Only binary_little_endian PLY 1.0 is supported.')
  }

  let inVertexElement = false
  let pointCount = 0
  let recordLength = 0
  const properties: PlyProperty[] = []

  for (const rawLine of lines) {
    const tokens = rawLine.trim().split(/\s+/)
    if (tokens[0] === 'element') {
      inVertexElement = tokens[1] === 'vertex'
      if (inVertexElement) {
        pointCount = Number(tokens[2])
      }
      continue
    }
    if (tokens[0] !== 'property' || inVertexElement === false) {
      continue
    }
    if (tokens[1] === 'list') {
      throw new Error('List properties in the PLY vertex element are not supported.')
    }

    const type = TYPE_ALIASES[tokens[1] ?? '']
    const name = tokens[2]
    if (type === undefined || name === undefined) {
      throw new Error(`Unsupported PLY vertex property: ${rawLine.trim()}`)
    }
    properties.push({ name: name.toLowerCase(), type, offset: recordLength })
    recordLength += TYPE_SIZES[type]
  }

  if (!Number.isSafeInteger(pointCount) || pointCount <= 0) {
    throw new Error('PLY contains no valid vertex count.')
  }
  if (recordLength <= 0) {
    throw new Error('PLY vertex element has no readable properties.')
  }

  for (const required of ['x', 'y', 'z']) {
    if (properties.some((property) => property.name === required) === false) {
      throw new Error(`PLY vertex property ${required} is missing.`)
    }
  }

  return { dataOffset, pointCount, recordLength, properties }
}

function readScalar(view: DataView, offset: number, type: PlyScalarType): number {
  if (type === 'char') return view.getInt8(offset)
  if (type === 'uchar') return view.getUint8(offset)
  if (type === 'short') return view.getInt16(offset, true)
  if (type === 'ushort') return view.getUint16(offset, true)
  if (type === 'int') return view.getInt32(offset, true)
  if (type === 'uint') return view.getUint32(offset, true)
  if (type === 'float') return view.getFloat32(offset, true)
  return view.getFloat64(offset, true)
}

function findProperty(header: PlyHeader, names: string[]): PlyProperty | undefined {
  return header.properties.find((property) => names.includes(property.name))
}

function parseRecords(
  buffer: ArrayBuffer,
  byteOffset: number,
  recordCount: number,
  header: PlyHeader,
  output: ParsedPoints,
  outputOffset: number,
): number {
  const view = new DataView(buffer)
  const xProperty = findProperty(header, ['x'])!
  const yProperty = findProperty(header, ['y'])!
  const zProperty = findProperty(header, ['z'])!
  const redProperty = findProperty(header, ['red', 'r', 'diffuse_red'])
  const greenProperty = findProperty(header, ['green', 'g', 'diffuse_green'])
  const blueProperty = findProperty(header, ['blue', 'b', 'diffuse_blue'])
  const intensityProperty = findProperty(header, ['intensity', 'scalar_intensity'])

  let written = 0
  for (let i = 0; i < recordCount; i += 1) {
    const base = byteOffset + i * header.recordLength
    if (base + header.recordLength > view.byteLength) break

    const x = readScalar(view, base + xProperty.offset, xProperty.type)
    const y = readScalar(view, base + yProperty.offset, yProperty.type)
    const z = readScalar(view, base + zProperty.offset, zProperty.type)
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) continue

    const target = outputOffset + written
    output.positions[target * 3] = x
    output.positions[target * 3 + 1] = y
    output.positions[target * 3 + 2] = z

    if (output.colors && redProperty && greenProperty && blueProperty) {
      output.colors[target * 3] = readScalar(view, base + redProperty.offset, redProperty.type)
      output.colors[target * 3 + 1] = readScalar(
        view,
        base + greenProperty.offset,
        greenProperty.type,
      )
      output.colors[target * 3 + 2] = readScalar(
        view,
        base + blueProperty.offset,
        blueProperty.type,
      )
    }
    if (output.intensity && intensityProperty) {
      output.intensity[target] = readScalar(
        view,
        base + intensityProperty.offset,
        intensityProperty.type,
      )
    }
    written += 1
  }
  return written
}

function createPointArrays(header: PlyHeader, pointCount: number): ParsedPoints {
  const hasRgb =
    findProperty(header, ['red', 'r', 'diffuse_red']) !== undefined &&
    findProperty(header, ['green', 'g', 'diffuse_green']) !== undefined &&
    findProperty(header, ['blue', 'b', 'diffuse_blue']) !== undefined
  const hasIntensity = findProperty(header, ['intensity', 'scalar_intensity']) !== undefined

  return {
    positions: new Float32Array(pointCount * 3),
    colors: hasRgb ? new Uint8Array(pointCount * 3) : undefined,
    intensity: hasIntensity ? new Float32Array(pointCount) : undefined,
    pointCount,
  }
}

function trimPoints(points: ParsedPoints, pointCount: number): ParsedPoints {
  if (pointCount === points.pointCount) return points
  return {
    positions: points.positions.slice(0, pointCount * 3),
    colors: points.colors?.slice(0, pointCount * 3),
    intensity: points.intensity?.slice(0, pointCount),
    pointCount,
  }
}

function samplePoints(points: ParsedPoints, targetCount: number): ParsedPoints {
  if (targetCount >= points.pointCount) return points
  const sampled = createPointArrays(
    {
      dataOffset: 0,
      pointCount: points.pointCount,
      recordLength: 0,
      properties: [
        ...(points.colors
          ? [
              { name: 'red', type: 'uchar' as const, offset: 0 },
              { name: 'green', type: 'uchar' as const, offset: 0 },
              { name: 'blue', type: 'uchar' as const, offset: 0 },
            ]
          : []),
        ...(points.intensity ? [{ name: 'intensity', type: 'float' as const, offset: 0 }] : []),
      ],
    },
    targetCount,
  )

  for (let i = 0; i < targetCount; i += 1) {
    const source = Math.floor((i * points.pointCount) / targetCount)
    sampled.positions.set(points.positions.subarray(source * 3, source * 3 + 3), i * 3)
    if (sampled.colors && points.colors) {
      sampled.colors.set(points.colors.subarray(source * 3, source * 3 + 3), i * 3)
    }
    if (sampled.intensity && points.intensity) sampled.intensity[i] = points.intensity[source]
  }
  return sampled
}

function computeBounds(positions: Float32Array): PointCloudData['bounds'] {
  if (positions.length < 3) return undefined
  let minX = positions[0]
  let minY = positions[1]
  let minZ = positions[2]
  let maxX = positions[0]
  let maxY = positions[1]
  let maxZ = positions[2]
  for (let i = 3; i < positions.length; i += 3) {
    minX = Math.min(minX, positions[i])
    minY = Math.min(minY, positions[i + 1])
    minZ = Math.min(minZ, positions[i + 2])
    maxX = Math.max(maxX, positions[i])
    maxY = Math.max(maxY, positions[i + 1])
    maxZ = Math.max(maxZ, positions[i + 2])
  }
  return { min: [minX, minY, minZ], max: [maxX, maxY, maxZ] }
}

function toPointCloudData(
  points: ParsedPoints,
  sourcePointCount: number,
  maxPoints: number,
): PointCloudData {
  if (points.pointCount === 0) throw new Error('PLY contains no readable points.')

  const coarseCount = Math.min(points.pointCount, maxPoints)
  const mediumCount = Math.min(points.pointCount, maxPoints * DEFAULT_MEDIUM_LOD_MULTIPLIER)
  const coarse = samplePoints(points, coarseCount)
  const medium = samplePoints(points, mediumCount)
  const sampled = (id: string, level: ParsedPoints): PointCloudLodLevel => ({
    id,
    ...level,
    sampled: level.pointCount < sourcePointCount,
    sampleStep: Math.max(1, Math.round(sourcePointCount / level.pointCount)),
  })
  const lodLevels = [sampled('coarse', coarse)]
  if (medium.pointCount > coarse.pointCount) lodLevels.push(sampled('medium', medium))
  if (points.pointCount > medium.pointCount) lodLevels.push(sampled('fine', points))

  const bounds = computeBounds(points.positions)
  const referenceLevel = lodLevels[lodLevels.length - 1]

  return {
    positions: coarse.positions,
    colors: coarse.colors,
    intensity: coarse.intensity,
    pointCount: coarse.pointCount,
    sourcePointCount,
    sampled: coarse.pointCount < sourcePointCount,
    sampleStep: Math.max(1, Math.round(sourcePointCount / coarse.pointCount)),
    lodLevels,
    spatialChunks: bounds ? buildSpatialChunks(referenceLevel, bounds) : undefined,
    bounds,
    attributes: {
      hasRGB: points.colors !== undefined,
      hasIntensity: points.intensity !== undefined,
    },
  }
}

export function parsePlyToPointCloudData(
  buffer: ArrayBuffer,
  options: PlyLoadOptions = {},
): PointCloudData {
  const header = parseHeader(
    new Uint8Array(buffer, 0, Math.min(buffer.byteLength, HEADER_READ_BYTES)),
  )
  const availableCount = Math.min(
    header.pointCount,
    Math.floor((buffer.byteLength - header.dataOffset) / header.recordLength),
  )
  const fineLimit = (options.maxPoints ?? DEFAULT_MAX_RENDER_POINTS) * DEFAULT_FINE_LOD_MULTIPLIER
  const fineCount = Math.min(availableCount, fineLimit)
  const points = createPointArrays(header, fineCount)

  for (let i = 0; i < fineCount; i += 1) {
    const sourceIndex = Math.floor((i * availableCount) / fineCount)
    parseRecords(
      buffer,
      header.dataOffset + sourceIndex * header.recordLength,
      1,
      header,
      points,
      i,
    )
  }
  return toPointCloudData(points, header.pointCount, options.maxPoints ?? DEFAULT_MAX_RENDER_POINTS)
}

export async function loadPlyFromFile(
  file: File,
  options: PlyLoadOptions = {},
): Promise<PointCloudData> {
  try {
    const headerBytes = new Uint8Array(await file.slice(0, HEADER_READ_BYTES).arrayBuffer())
    const header = parseHeader(headerBytes)
    const availableCount = Math.min(
      header.pointCount,
      Math.floor((file.size - header.dataOffset) / header.recordLength),
    )
    if (availableCount <= 0) throw new Error('PLY contains no complete vertex records.')

    const maxPoints = options.maxPoints ?? DEFAULT_MAX_RENDER_POINTS
    const fineTarget = Math.min(availableCount, maxPoints * DEFAULT_FINE_LOD_MULTIPLIER)
    const points = createPointArrays(header, fineTarget)

    if (fineTarget === availableCount) {
      const data = await file
        .slice(header.dataOffset, header.dataOffset + availableCount * header.recordLength)
        .arrayBuffer()
      const written = parseRecords(data, 0, availableCount, header, points, 0)
      options.onProgress?.(1)
      return toPointCloudData(trimPoints(points, written), header.pointCount, maxPoints)
    }

    const segmentCount = Math.min(MAX_SPARSE_SEGMENTS, Math.ceil(fineTarget / POINTS_PER_SEGMENT))
    const baseSegmentSize = Math.floor(fineTarget / segmentCount)
    let remainder = fineTarget % segmentCount
    let written = 0

    for (let segment = 0; segment < segmentCount; segment += 1) {
      const segmentSize = baseSegmentSize + (remainder > 0 ? 1 : 0)
      remainder = Math.max(0, remainder - 1)
      const maxStart = availableCount - segmentSize
      const sourceStart =
        segmentCount === 1 ? 0 : Math.floor((segment * maxStart) / (segmentCount - 1))
      const byteStart = header.dataOffset + sourceStart * header.recordLength
      const data = await file
        .slice(byteStart, byteStart + segmentSize * header.recordLength)
        .arrayBuffer()
      written += parseRecords(data, 0, segmentSize, header, points, written)

      if (segment % 8 === 0 || segment === segmentCount - 1) {
        options.onProgress?.((segment + 1) / segmentCount)
        await new Promise<void>((resolve) => setTimeout(resolve, 0))
      }
    }

    return toPointCloudData(trimPoints(points, written), header.pointCount, maxPoints)
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown PLY parse error'
    throw new Error(`Failed to load PLY: ${message}`)
  }
}
