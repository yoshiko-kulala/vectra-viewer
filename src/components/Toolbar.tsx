import { useId } from 'react'
import type { DisplayMode, ModeAvailability } from '../features/viewer/lib/displayMode'

type ToolbarProps = {
  onResetView: (() => void) | null
  onLoadPcdFile: (file: File) => void
  onLoadLasFile: (file: File) => void
  onLoadPlyFile: (file: File) => void
  onLoadYamlFile: (file: File) => void
  onToggleAnnotations: () => void
  onTogglePlacementMode: () => void
  onToggleKeyboardFlightMode: () => void
  onOpenControllerSettings: () => void
  annotationPlacementMode: boolean
  keyboardFlightMode: boolean
  controllerLabel: string
  annotationsVisible: boolean
  onDisplayModeChange: (mode: DisplayMode) => void
  onPointSizeChange: (size: number) => void
  onMonoColorChange: (color: string) => void
  displayMode: DisplayMode
  modeAvailability: ModeAvailability
  pointSize: number
  monoColor: string
  loading: boolean
  loadingLabel: string
}

export function Toolbar({
  onResetView,
  onLoadPcdFile,
  onLoadLasFile,
  onLoadPlyFile,
  onLoadYamlFile,
  onToggleAnnotations,
  onTogglePlacementMode,
  onToggleKeyboardFlightMode,
  onOpenControllerSettings,
  annotationPlacementMode,
  keyboardFlightMode,
  controllerLabel,
  annotationsVisible,
  onDisplayModeChange,
  onPointSizeChange,
  onMonoColorChange,
  displayMode,
  modeAvailability,
  pointSize,
  monoColor,
  loading,
  loadingLabel,
}: ToolbarProps) {
  const pcdFileInputId = useId()
  const lasFileInputId = useId()
  const plyFileInputId = useId()
  const yamlFileInputId = useId()

  return (
    <header className="toolbar">
      <div className="toolbar-left">
        <h1>Vectra Viewer</h1>
        <span className="status-tag">{loading ? loadingLabel : 'PCD/LAS/PLY loader ready'}</span>
      </div>
      <div className="toolbar-right">
        <label htmlFor={pcdFileInputId} className={'file-button' + (loading ? ' is-disabled' : '')}>
          Load PCD File
        </label>
        <input
          id={pcdFileInputId}
          className="file-input"
          type="file"
          accept=".pcd"
          disabled={loading}
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) {
              onLoadPcdFile(file)
              event.target.value = ''
            }
          }}
        />

        <label htmlFor={plyFileInputId} className={'file-button' + (loading ? ' is-disabled' : '')}>
          Load PLY File
        </label>
        <input
          id={plyFileInputId}
          className="file-input"
          type="file"
          accept=".ply"
          disabled={loading}
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) {
              onLoadPlyFile(file)
              event.target.value = ''
            }
          }}
        />

        <label htmlFor={lasFileInputId} className={'file-button' + (loading ? ' is-disabled' : '')}>
          Load LAS File
        </label>
        <input
          id={lasFileInputId}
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

        <label
          htmlFor={yamlFileInputId}
          className={'file-button' + (loading ? ' is-disabled' : '')}
        >
          Load YAML
        </label>
        <input
          id={yamlFileInputId}
          className="file-input"
          type="file"
          accept=".yaml,.yml,text/yaml,application/yaml"
          disabled={loading}
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) {
              onLoadYamlFile(file)
              event.target.value = ''
            }
          }}
        />

        <button type="button" onClick={onToggleAnnotations}>
          Annotations {annotationsVisible ? 'ON' : 'OFF'}
        </button>

        <button
          type="button"
          className={annotationPlacementMode ? 'toolbar-toggle is-active' : 'toolbar-toggle'}
          onClick={onTogglePlacementMode}
        >
          Placement {annotationPlacementMode ? 'ON' : 'OFF'}
        </button>

        <button
          type="button"
          className={keyboardFlightMode ? 'toolbar-toggle is-active' : 'toolbar-toggle'}
          onClick={onToggleKeyboardFlightMode}
        >
          Flight {keyboardFlightMode ? 'ON' : 'OFF'}
        </button>

        <button type="button" onClick={onOpenControllerSettings} title={controllerLabel}>
          Controller: {controllerLabel}
        </button>

        <label className="control-label" htmlFor="display-mode-select">
          Display Mode
        </label>
        <select
          id="display-mode-select"
          className="control-select"
          value={displayMode}
          onChange={(event) => onDisplayModeChange(event.target.value as DisplayMode)}
        >
          <option value="mono" disabled={modeAvailability.mono === false}>
            Mono
          </option>
          <option value="rgb" disabled={modeAvailability.rgb === false}>
            RGB
          </option>
          <option value="intensity" disabled={modeAvailability.intensity === false}>
            Intensity
          </option>
        </select>

        <label className="control-label" htmlFor="point-size-range">
          Point Size
        </label>
        <input
          id="point-size-range"
          className="control-range"
          type="range"
          min={0.01}
          max={0.2}
          step={0.01}
          value={pointSize}
          onChange={(event) => onPointSizeChange(Number(event.target.value))}
        />

        <label className="control-label" htmlFor="mono-color-input">
          Mono Color
        </label>
        <input
          id="mono-color-input"
          className="control-color"
          type="color"
          value={monoColor}
          onChange={(event) => onMonoColorChange(event.target.value)}
        />

        <button type="button" onClick={() => onResetView?.()} disabled={onResetView === null}>
          Reset View
        </button>
      </div>
    </header>
  )
}
