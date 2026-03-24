type ToolbarProps = {
  onResetView: (() => void) | null
}

export function Toolbar({ onResetView }: ToolbarProps) {
  return (
    <header className="toolbar">
      <div className="toolbar-left">
        <h1>Vectra Viewer</h1>
        <span className="status-tag">No point cloud loaded</span>
      </div>
      <div className="toolbar-right">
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
