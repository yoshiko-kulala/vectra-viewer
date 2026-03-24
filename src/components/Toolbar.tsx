type ToolbarProps = {
  onResetView: (() => void) | null
  onLoadSamplePcd: () => void
  loading: boolean
}

export function Toolbar({ onResetView, onLoadSamplePcd, loading }: ToolbarProps) {
  return (
    <header className="toolbar">
      <div className="toolbar-left">
        <h1>Vectra Viewer</h1>
        <span className="status-tag">{loading ? 'Loading sample PCD...' : 'PCD loader ready'}</span>
      </div>
      <div className="toolbar-right">
        <button type="button" onClick={onLoadSamplePcd} disabled={loading}>
          Load Sample PCD
        </button>
        <button type="button" disabled>
          Display Mode
        </button>
        <button type="button" disabled>
          Point Size
        </button>
        <button type="button" onClick={() => onResetView?.()} disabled={!onResetView}>
          Reset View
        </button>
      </div>
    </header>
  )
}
