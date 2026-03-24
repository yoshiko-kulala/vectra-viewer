type SidebarProps = {
  sourceLabel: string | null
  pointCount: number
  hasRGB: boolean
  hasIntensity: boolean
  loadError: string | null
}

export function Sidebar({ sourceLabel, pointCount, hasRGB, hasIntensity, loadError }: SidebarProps) {
  return (
    <aside className="sidebar" aria-label="Annotation sidebar">
      <h2>Point Cloud Status</h2>
      <p>Source: {sourceLabel ?? 'none'}</p>
      <p>{pointCount > 0 ? `Loaded points: ${pointCount}` : 'No point cloud loaded yet.'}</p>
      <p>RGB: {hasRGB ? 'available' : 'not available'}</p>
      <p>Intensity: {hasIntensity ? 'available' : 'not available'}</p>
      {loadError ? <p className="error-text">{loadError}</p> : null}
    </aside>
  )
}
