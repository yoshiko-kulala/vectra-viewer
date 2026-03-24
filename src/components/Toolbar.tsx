import { useId } from 'react'

type ToolbarProps = {
  onResetView: (() => void) | null
  onLoadSamplePcd: () => void
  onLoadSampleLas: () => void
  onLoadLasFile: (file: File) => void
  loading: boolean
  loadingLabel: string
}

export function Toolbar({
  onResetView,
  onLoadSamplePcd,
  onLoadSampleLas,
  onLoadLasFile,
  loading,
  loadingLabel,
}: ToolbarProps) {
  const fileInputId = useId()

  return (
    <header className="toolbar">
      <div className="toolbar-left">
        <h1>Vectra Viewer</h1>
        <span className="status-tag">{loading ? loadingLabel : 'PCD/LAS loader ready'}</span>
      </div>
      <div className="toolbar-right">
        <button type="button" onClick={onLoadSamplePcd} disabled={loading}>
          Load Sample PCD
        </button>
        <button type="button" onClick={onLoadSampleLas} disabled={loading}>
          Load Sample LAS
        </button>
        <label htmlFor={fileInputId} className={`file-button ${loading ? 'is-disabled' : ''}`}>
          Load LAS File
        </label>
        <input
          id={fileInputId}
          className="file-input"
          type="file"
          accept=".las"
          disabled={loading}
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) {
              onLoadLasFile(file)
              event.target.value = ''
            }
          }}
        />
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
