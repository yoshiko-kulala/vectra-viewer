import { describe, expect, it } from 'vitest'
import {
  parseAnnotationYaml,
  serializeAnnotationYaml,
} from '../../features/annotations/annotationYaml'
import { SAMPLE_ANNOTATIONS_YAML } from '../../features/annotations/sampleAnnotationsYaml'

describe('parseAnnotationYaml', () => {
  it('parses valid annotation yaml', () => {
    const annotations = parseAnnotationYaml(SAMPLE_ANNOTATIONS_YAML)

    expect(annotations).toHaveLength(2)
    expect(annotations[0].id).toBe('signboard_001')
    expect(annotations[1].attachment?.type).toBe('text')
  })

  it('throws meaningful error for invalid yaml shape', () => {
    expect(() => parseAnnotationYaml('foo: bar')).toThrow('"annotations" array is required')
  })

  it('throws meaningful error for invalid annotation field', () => {
    const invalid = `annotations:\n  - id: a\n    title: b\n    description: c\n    position:\n      x: nope\n      y: 0\n      z: 0\n`

    expect(() => parseAnnotationYaml(invalid)).toThrow('position.x must be a number')
  })
})

describe('serializeAnnotationYaml', () => {
  it('serializes and parses back without losing annotation fields', () => {
    const parsed = parseAnnotationYaml(SAMPLE_ANNOTATIONS_YAML)
    const yamlText = serializeAnnotationYaml(parsed)
    const roundTrip = parseAnnotationYaml(yamlText)

    expect(roundTrip).toEqual(parsed)
  })
})
