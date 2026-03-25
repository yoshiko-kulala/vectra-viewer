import { useEffect, useState } from 'react'
import { resolveAttachmentPath } from '../features/annotations/attachmentPath'
import type { DisplayMode } from '../features/viewer/lib/displayMode'
import type { Annotation, AttachmentType } from '../types/annotation'

type SidebarProps = {
  sourceLabel: string | null
  annotationCount: number
  annotationsVisible: boolean
  annotationError: string | null
  annotations: Annotation[]
  selectedAnnotation: Annotation | null
  selectedAnnotationId: string | null
  onSelectAnnotation: (annotationId: string) => void
  onUpdateAnnotation: (
    annotationId: string,
    updates: Partial<Pick<Annotation, 'title' | 'description' | 'attachment'>>,
  ) => void
  onDeleteAnnotation: (annotationId: string) => void
  onExportAnnotations: () => void
  onSaveAnnotations: () => void
  pointCount: number
  sourcePointCount: number
  sampled: boolean
  sampleStep: number
  hasRGB: boolean
  hasIntensity: boolean
  displayMode: DisplayMode
  loadError: string | null
}

export function Sidebar({
  sourceLabel,
  annotationCount,
  annotationsVisible,
  annotationError,
  annotations,
  selectedAnnotation,
  selectedAnnotationId,
  onSelectAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
  onExportAnnotations,
  onSaveAnnotations,
  pointCount,
  sourcePointCount,
  sampled,
  sampleStep,
  hasRGB,
  hasIntensity,
  displayMode,
  loadError,
}: SidebarProps) {
  const selectedAttachment = selectedAnnotation?.attachment
  const selectedAttachmentType = selectedAttachment?.type ?? 'none'
  const resolvedAttachmentPath =
    selectedAttachment === undefined ? null : resolveAttachmentPath(selectedAttachment.path)
  const [textAttachmentContent, setTextAttachmentContent] = useState<string | null>(null)
  const [textAttachmentLoading, setTextAttachmentLoading] = useState(false)
  const [textAttachmentError, setTextAttachmentError] = useState<string | null>(null)

  useEffect(() => {
    if (selectedAttachment?.type !== 'text' || resolvedAttachmentPath === null) {
      setTextAttachmentLoading(false)
      setTextAttachmentError(null)
      setTextAttachmentContent(null)
      return
    }

    const controller = new AbortController()

    const loadText = async () => {
      try {
        setTextAttachmentLoading(true)
        setTextAttachmentError(null)
        setTextAttachmentContent(null)

        const response = await fetch(resolvedAttachmentPath, {
          signal: controller.signal,
          cache: 'no-store',
        })

        if (response.ok === false) {
          throw new Error('HTTP ' + response.status)
        }

        const text = await response.text()
        const normalized = text.trimStart().toLowerCase()

        if (normalized.startsWith('<!doctype html') || normalized.startsWith('<html')) {
          throw new Error('Attachment path resolved to HTML instead of text data.')
        }

        setTextAttachmentContent(text)
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return
        }

        const message =
          error instanceof Error ? error.message : 'Unknown error while loading text attachment.'
        setTextAttachmentError('Text attachment could not be loaded: ' + message)
      } finally {
        setTextAttachmentLoading(false)
      }
    }

    void loadText()

    return () => {
      controller.abort()
    }
  }, [resolvedAttachmentPath, selectedAttachment?.type])

  const handleAttachmentTypeChange = (nextType: AttachmentType | 'none') => {
    if (selectedAnnotation === null) {
      return
    }

    if (nextType === 'none') {
      onUpdateAnnotation(selectedAnnotation.id, { attachment: undefined })
      return
    }

    const currentPath = selectedAnnotation.attachment?.path ?? ''
    onUpdateAnnotation(selectedAnnotation.id, {
      attachment: {
        type: nextType,
        path: currentPath,
      },
    })
  }

  const handleAttachmentPathChange = (nextPath: string) => {
    if (selectedAnnotation === null) {
      return
    }

    const attachmentType = selectedAnnotation.attachment?.type
    if (attachmentType === undefined) {
      return
    }

    onUpdateAnnotation(selectedAnnotation.id, {
      attachment: {
        type: attachmentType,
        path: nextPath,
      },
    })
  }

  return (
    <aside className='sidebar' aria-label='Annotation sidebar'>
      <h2>Point Cloud Status</h2>
      <p>Source: {sourceLabel ?? 'none'}</p>
      <p>{pointCount > 0 ? 'Rendered points: ' + pointCount : 'No point cloud loaded yet.'}</p>
      {pointCount > 0 ? <p>Source points: {sourcePointCount}</p> : null}
      {sampled ? <p>Sampling: enabled (every {sampleStep} points)</p> : null}
      <p>Mode: {displayMode}</p>
      <p>RGB: {hasRGB ? 'available' : 'not available'}</p>
      <p>Intensity: {hasIntensity ? 'available' : 'not available'}</p>
      <p>Annotations: {annotationCount}</p>
      <p>Annotation visibility: {annotationsVisible ? 'ON' : 'OFF'}</p>
      {annotationError ? <p className='error-text'>{annotationError}</p> : null}
      {loadError ? <p className='error-text'>{loadError}</p> : null}

      <h2>Annotation List</h2>
      <div className='annotation-actions'>
        <button type='button' className='annotation-action-button' onClick={onExportAnnotations}>
          Download YAML
        </button>
        <button type='button' className='annotation-action-button' onClick={onSaveAnnotations}>
          Save YAML
        </button>
      </div>
      {annotations.length === 0 ? (
        <p>No annotations loaded.</p>
      ) : (
        <div className='annotation-list'>
          {annotations.map((annotation) => {
            const selected = annotation.id === selectedAnnotationId
            return (
              <button
                key={annotation.id}
                type='button'
                className={selected ? 'annotation-item is-selected' : 'annotation-item'}
                onClick={() => onSelectAnnotation(annotation.id)}
              >
                <span className='annotation-item-title'>{annotation.title}</span>
                <span className='annotation-item-id'>{annotation.id}</span>
              </button>
            )
          })}
        </div>
      )}

      <h2>Selected Annotation</h2>
      {selectedAnnotation ? (
        <>
          <p>Selected annotation: {selectedAnnotation.id}</p>

          <label className='annotation-edit-label' htmlFor='annotation-title-input'>
            Title
          </label>
          <input
            id='annotation-title-input'
            className='annotation-edit-input'
            type='text'
            value={selectedAnnotation.title}
            onChange={(event) =>
              onUpdateAnnotation(selectedAnnotation.id, {
                title: event.target.value,
              })
            }
          />

          <label className='annotation-edit-label' htmlFor='annotation-description-input'>
            Description
          </label>
          <textarea
            id='annotation-description-input'
            className='annotation-edit-textarea'
            value={selectedAnnotation.description}
            onChange={(event) =>
              onUpdateAnnotation(selectedAnnotation.id, {
                description: event.target.value,
              })
            }
          />

          <p>
            Position: {selectedAnnotation.position.x}, {selectedAnnotation.position.y},{' '}
            {selectedAnnotation.position.z}
          </p>

          <label className='annotation-edit-label' htmlFor='annotation-attachment-type'>
            Attachment Type
          </label>
          <select
            id='annotation-attachment-type'
            className='annotation-edit-input'
            value={selectedAttachmentType}
            onChange={(event) =>
              handleAttachmentTypeChange(event.target.value as AttachmentType | 'none')
            }
          >
            <option value='none'>none</option>
            <option value='pdf'>pdf</option>
            <option value='text'>text</option>
          </select>

          <label className='annotation-edit-label' htmlFor='annotation-attachment-path'>
            Attachment Path
          </label>
          <input
            id='annotation-attachment-path'
            className='annotation-edit-input'
            type='text'
            value={selectedAttachment?.path ?? ''}
            onChange={(event) => handleAttachmentPathChange(event.target.value)}
            disabled={selectedAttachmentType === 'none'}
          />

          <div className='annotation-actions'>
            <button
              type='button'
              className='annotation-action-button danger'
              onClick={() => onDeleteAnnotation(selectedAnnotation.id)}
            >
              Delete Annotation
            </button>
          </div>

          {selectedAttachment ? (
            <p>
              Attachment: {selectedAttachment.type} ({selectedAttachment.path})
            </p>
          ) : (
            <p>Attachment: none</p>
          )}

          <h2>Attachment Viewer</h2>
          {selectedAttachment === undefined ? <p>No attachment for selected annotation.</p> : null}

          {selectedAttachment?.type === 'pdf' ? (
            resolvedAttachmentPath ? (
              <div className='attachment-panel'>
                <iframe
                  className='attachment-pdf'
                  title='PDF attachment preview'
                  src={resolvedAttachmentPath}
                />
                <a
                  className='attachment-link'
                  href={resolvedAttachmentPath}
                  target='_blank'
                  rel='noreferrer noopener'
                >
                  Open PDF in new tab
                </a>
              </div>
            ) : (
              <p className='error-text'>Attachment path is empty.</p>
            )
          ) : null}

          {selectedAttachment?.type === 'text' ? (
            resolvedAttachmentPath ? (
              <div className='attachment-panel'>
                {textAttachmentLoading ? <p>Loading text attachment...</p> : null}
                {textAttachmentError ? <p className='error-text'>{textAttachmentError}</p> : null}
                {textAttachmentContent !== null ? (
                  <pre className='attachment-text-content'>{textAttachmentContent}</pre>
                ) : null}
                <a
                  className='attachment-link'
                  href={resolvedAttachmentPath}
                  target='_blank'
                  rel='noreferrer noopener'
                >
                  Open text in new tab
                </a>
              </div>
            ) : (
              <p className='error-text'>Attachment path is empty.</p>
            )
          ) : null}
        </>
      ) : (
        <p>No annotation selected.</p>
      )}
    </aside>
  )
}
