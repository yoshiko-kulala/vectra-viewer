import { dump as dumpYaml, load as loadYaml } from 'js-yaml'
import type { Annotation, AttachmentType } from '../../types/annotation'

type RawAnnotation = {
  id?: unknown
  title?: unknown
  description?: unknown
  position?: {
    x?: unknown
    y?: unknown
    z?: unknown
  }
  attachment?: {
    type?: unknown
    path?: unknown
  }
}

type RawDocument = {
  annotations?: unknown
}

function isAttachmentType(value: unknown): value is AttachmentType {
  return value === 'text' || value === 'pdf'
}

function assertString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Invalid annotation field: ${fieldName} must be a non-empty string.`)
  }
  return value
}

function assertNumber(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new Error(`Invalid annotation field: ${fieldName} must be a number.`)
  }
  return value
}

function validateAnnotation(raw: RawAnnotation, index: number): Annotation {
  const prefix = `annotations[${index}]`

  const id = assertString(raw.id, `${prefix}.id`)
  const title = assertString(raw.title, `${prefix}.title`)
  const description = assertString(raw.description, `${prefix}.description`)

  if (!raw.position || typeof raw.position !== 'object') {
    throw new Error(`Invalid annotation field: ${prefix}.position is required.`)
  }

  const position = {
    x: assertNumber(raw.position.x, `${prefix}.position.x`),
    y: assertNumber(raw.position.y, `${prefix}.position.y`),
    z: assertNumber(raw.position.z, `${prefix}.position.z`),
  }

  if (!raw.attachment) {
    return { id, title, description, position }
  }

  if (typeof raw.attachment !== 'object') {
    throw new Error(`Invalid annotation field: ${prefix}.attachment must be an object.`)
  }

  const attachmentType = raw.attachment.type
  if (!isAttachmentType(attachmentType)) {
    throw new Error(`Invalid annotation field: ${prefix}.attachment.type must be text or pdf.`)
  }

  const attachmentPath = assertString(raw.attachment.path, `${prefix}.attachment.path`)

  return {
    id,
    title,
    description,
    position,
    attachment: {
      type: attachmentType,
      path: attachmentPath,
    },
  }
}

export function parseAnnotationYaml(yamlText: string): Annotation[] {
  let parsed: RawDocument

  try {
    parsed = (loadYaml(yamlText) as RawDocument) ?? {}
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown YAML parse error'
    throw new Error(`Failed to parse annotation YAML: ${message}`)
  }

  if (!Array.isArray(parsed.annotations)) {
    throw new Error('Invalid annotation YAML: "annotations" array is required.')
  }

  return parsed.annotations.map((item, index) => {
    if (!item || typeof item !== 'object') {
      throw new Error(`Invalid annotation YAML: annotations[${index}] must be an object.`)
    }
    return validateAnnotation(item as RawAnnotation, index)
  })
}

export function serializeAnnotationYaml(annotations: Annotation[]): string {
  const payload = {
    annotations: annotations.map((annotation) => {
      const serialized = {
        id: annotation.id,
        title: annotation.title,
        description: annotation.description,
        position: {
          x: annotation.position.x,
          y: annotation.position.y,
          z: annotation.position.z,
        },
      } as {
        id: string
        title: string
        description: string
        position: { x: number; y: number; z: number }
        attachment?: { type: AttachmentType; path: string }
      }

      if (annotation.attachment !== undefined) {
        serialized.attachment = {
          type: annotation.attachment.type,
          path: annotation.attachment.path,
        }
      }

      return serialized
    }),
  }

  return dumpYaml(payload, {
    noRefs: true,
    lineWidth: 120,
  })
}
