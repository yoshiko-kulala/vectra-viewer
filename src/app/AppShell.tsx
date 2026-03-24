import { useCallback, useState } from 'react'
import { Toolbar } from '../components/Toolbar'
import { Sidebar } from '../components/Sidebar'
import { loadLasFromArrayBuffer, loadLasFromUrl } from '../features/loaders/lasLoader'
import { loadPcdFromArrayBuffer } from '../features/loaders/pcdLoader'
import { SAMPLE_PCD_ASCII } from '../features/loaders/samplePcd'
import { ThreeViewer } from '../features/viewer/components/ThreeViewer'
import type { PointCloudData } from '../types/pointCloud'

const LOCAL_SAMPLE_LAS_URL = '/sample-data/map0_converted.las'

export function AppShell() {
  const [resetView, setResetView] = useState<(() => void) | null>(null)
  const [pointCloudData, setPointCloudData] = useState<PointCloudData | null>(null)
  const [sourceLabel, setSourceLabel] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadingLabel, setLoadingLabel] = useState('Loading...')
  const [loadError, setLoadError] = useState<string | null>(null)

  const handleResetViewReady = useCallback((nextResetView: (() => void) | null) => {
    if (nextResetView === null) {
      setResetView(null)
      return
    }

    setResetView(() => nextResetView)
  }, [])

  const handleLoadSamplePcd = useCallback(async () => {
    try {
      setLoading(true)
      setLoadingLabel('Loading sample PCD...')
      setLoadError(null)
      const buffer = new TextEncoder().encode(SAMPLE_PCD_ASCII).buffer
      const loaded = await loadPcdFromArrayBuffer(buffer)
      setPointCloudData(loaded)
      setSourceLabel('sample.pcd (embedded)')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load sample PCD.'
      setLoadError(message)
      setPointCloudData(null)
      setSourceLabel(null)
    } finally {
      setLoading(false)
    }
  }, [])

  const handleLoadSampleLas = useCallback(async () => {
    try {
      setLoading(true)
      setLoadingLabel('Loading sample LAS...')
      setLoadError(null)
      const loaded = await loadLasFromUrl(LOCAL_SAMPLE_LAS_URL)
      setPointCloudData(loaded)
      setSourceLabel(`sample.las (${LOCAL_SAMPLE_LAS_URL})`)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load sample LAS.'
      setLoadError(message)
      setPointCloudData(null)
      setSourceLabel(null)
    } finally {
      setLoading(false)
    }
  }, [])

  const handleLoadLasFile = useCallback(async (file: File) => {
    try {
      setLoading(true)
      setLoadingLabel(`Loading LAS file: ${file.name}`)
      setLoadError(null)
      const buffer = await file.arrayBuffer()
      const loaded = await loadLasFromArrayBuffer(buffer)
      setPointCloudData(loaded)
      setSourceLabel(file.name)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load LAS file.'
      setLoadError(message)
      setPointCloudData(null)
      setSourceLabel(null)
    } finally {
      setLoading(false)
    }
  }, [])

  return (
    <div className="app-shell">
      <Toolbar
        onResetView={resetView}
        onLoadSamplePcd={handleLoadSamplePcd}
        onLoadSampleLas={handleLoadSampleLas}
        onLoadLasFile={handleLoadLasFile}
        loading={loading}
        loadingLabel={loadingLabel}
      />
      <main className="content-layout">
        <ThreeViewer pointCloudData={pointCloudData} onResetViewReady={handleResetViewReady} />
        <Sidebar
          sourceLabel={sourceLabel}
          pointCount={pointCloudData?.pointCount ?? 0}
          sourcePointCount={pointCloudData?.sourcePointCount ?? 0}
          sampled={pointCloudData?.sampled ?? false}
          sampleStep={pointCloudData?.sampleStep ?? 1}
          hasRGB={pointCloudData?.attributes.hasRGB ?? false}
          hasIntensity={pointCloudData?.attributes.hasIntensity ?? false}
          loadError={loadError}
        />
      </main>
    </div>
  )
}
