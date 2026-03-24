import { useCallback, useState } from 'react'
import { Toolbar } from '../components/Toolbar'
import { Sidebar } from '../components/Sidebar'
import { loadPcdFromArrayBuffer } from '../features/loaders/pcdLoader'
import { SAMPLE_PCD_ASCII } from '../features/loaders/samplePcd'
import { ThreeViewer } from '../features/viewer/components/ThreeViewer'
import type { PointCloudData } from '../types/pointCloud'

export function AppShell() {
  const [resetView, setResetView] = useState<(() => void) | null>(null)
  const [pointCloudData, setPointCloudData] = useState<PointCloudData | null>(null)
  const [loading, setLoading] = useState(false)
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
      setLoadError(null)
      const buffer = new TextEncoder().encode(SAMPLE_PCD_ASCII).buffer
      const loaded = await loadPcdFromArrayBuffer(buffer)
      setPointCloudData(loaded)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load sample PCD.'
      setLoadError(message)
      setPointCloudData(null)
    } finally {
      setLoading(false)
    }
  }, [])

  return (
    <div className="app-shell">
      <Toolbar onResetView={resetView} onLoadSamplePcd={handleLoadSamplePcd} loading={loading} />
      <main className="content-layout">
        <ThreeViewer pointCloudData={pointCloudData} onResetViewReady={handleResetViewReady} />
        <Sidebar
          pointCount={pointCloudData?.pointCount ?? 0}
          hasRGB={pointCloudData?.attributes.hasRGB ?? false}
          hasIntensity={pointCloudData?.attributes.hasIntensity ?? false}
          loadError={loadError}
        />
      </main>
    </div>
  )
}
