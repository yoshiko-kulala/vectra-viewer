import { resolveAttachmentPath } from '../features/annotations/attachmentPath'
import type { DisplayMode } from '../features/viewer/lib/displayMode'
import type { Annotation } from '../types/annotation'

type SidebarProps = {
  sourceLabel: string | null
  annotationCount: number
  annotationsVisible: boolean
  annotationError: string | null
  annotations: Annotation[]
  selectedAnnotation: Annotation | null
  selectedAnnotationId: string | null
  onSelectAnnotation: (annotationId: string) => void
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
  const resolvedAttachmentPath =
    selectedAttachment === undefined ? null : resolveAttachmentPath(selectedAttachment.path)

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
          <p>Title: {selectedAnnotation.title}</p>
          <p>Description: {selectedAnnotation.description}</p>
          <p>
            Position: {selectedAnnotation.position.x}, {selectedAnnotation.position.y},{' '}
            {selectedAnnotation.position.z}
          </p>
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
                <iframe
                  className='attachment-text-frame'
                  title='Text attachment preview'
                  src={resolvedAttachmentPath}
                />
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
