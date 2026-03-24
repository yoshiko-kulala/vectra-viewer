type SidebarProps = {
  pointCount: number
  hasRGB: boolean
  hasIntensity: boolean
  loadError: string | null
}

export function Sidebar({ pointCount, hasRGB, hasIntensity, loadError }: SidebarProps) {
  return (
    <aside className="sidebar" aria-label="Annotation sidebar">
      <h2>Point Cloud Status</h2>
      <p>{pointCount > 0 ? `Loaded points: ${pointCount}` : 'No point cloud loaded yet.'}</p>
      <p>RGB: {hasRGB ? 'available' : 'not available'}</p>
      <p>Intensity: {hasIntensity ? 'available' : 'not available'}</p>
      {loadError ? <p className="error-text">{loadError}</p> : null}
    </aside>
  )
}
