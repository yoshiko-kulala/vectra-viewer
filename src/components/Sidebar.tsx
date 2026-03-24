import type { DisplayMode } from '../features/viewer/lib/displayMode'

type SidebarProps = {
  sourceLabel: string | null
  annotationCount: number
  annotationsVisible: boolean
  annotationError: string | null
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
  pointCount,
  sourcePointCount,
  sampled,
  sampleStep,
  hasRGB,
  hasIntensity,
  displayMode,
  loadError,
}: SidebarProps) {
  return (
    <aside className="sidebar" aria-label="Annotation sidebar">
      <h2>Point Cloud Status</h2>
      <p>Source: {sourceLabel ?? 'none'}</p>
      <p>{pointCount > 0 ? `Rendered points: ${pointCount}` : 'No point cloud loaded yet.'}</p>
      {pointCount > 0 ? <p>Source points: {sourcePointCount}</p> : null}
      {sampled ? <p>Sampling: enabled (every {sampleStep} points)</p> : null}
      <p>Mode: {displayMode}</p>
      <p>RGB: {hasRGB ? 'available' : 'not available'}</p>
      <p>Intensity: {hasIntensity ? 'available' : 'not available'}</p>
      <p>Annotations: {annotationCount}</p>
      <p>Annotation visibility: {annotationsVisible ? 'ON' : 'OFF'}</p>
      {annotationError ? <p className="error-text">{annotationError}</p> : null}
      {loadError ? <p className="error-text">{loadError}</p> : null}
    </aside>
  )
}
