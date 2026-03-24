import { useCallback, useEffect, useMemo, useState } from 'react'
import { Toolbar } from '../components/Toolbar'
import { Sidebar } from '../components/Sidebar'
import { parseAnnotationYaml } from '../features/annotations/annotationYaml'
import { SAMPLE_ANNOTATIONS_YAML } from '../features/annotations/sampleAnnotationsYaml'
import { loadLasFromArrayBuffer, loadLasFromUrl } from '../features/loaders/lasLoader'
import { loadPcdFromArrayBuffer } from '../features/loaders/pcdLoader'
import { SAMPLE_PCD_ASCII } from '../features/loaders/samplePcd'
import { ThreeViewer } from '../features/viewer/components/ThreeViewer'
import {
  getModeAvailability,
  resolveDisplayMode,
  type DisplayMode,
} from '../features/viewer/lib/displayMode'
import type { Annotation } from '../types/annotation'
import type { PointCloudData } from '../types/pointCloud'

const LOCAL_SAMPLE_LAS_URL = '/sample-data/map0_converted.las'

export function AppShell() {
  const [resetView, setResetView] = useState<(() => void) | null>(null)
  const [pointCloudData, setPointCloudData] = useState<PointCloudData | null>(null)
  const [sourceLabel, setSourceLabel] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadingLabel, setLoadingLabel] = useState('Loading...')
  const [loadError, setLoadError] = useState<string | null>(null)
  const [annotationError, setAnnotationError] = useState<string | null>(null)
  const [annotations, setAnnotations] = useState<Annotation[]>([])
  const [annotationsVisible, setAnnotationsVisible] = useState(true)
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null)
  const [focusRequestNonce, setFocusRequestNonce] = useState(0)
  const [displayMode, setDisplayMode] = useState<DisplayMode>('mono')
  const [pointSize, setPointSize] = useState(0.04)
  const [monoColor, setMonoColor] = useState('#8ec5ff')

  const modeAvailability = useMemo(() => getModeAvailability(pointCloudData), [pointCloudData])

  const updatePointCloudData = useCallback((data: PointCloudData | null) => {
    setPointCloudData(data)
    setDisplayMode((current) => resolveDisplayMode(data, current))
  }, [])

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
      updatePointCloudData(loaded)
      setSourceLabel('sample.pcd (embedded)')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load sample PCD.'
      setLoadError(message)
      updatePointCloudData(null)
      setSourceLabel(null)
    } finally {
      setLoading(false)
    }
  }, [updatePointCloudData])

  const handleLoadSampleLas = useCallback(async () => {
    try {
      setLoading(true)
      setLoadingLabel('Loading sample LAS...')
      setLoadError(null)
      const loaded = await loadLasFromUrl(LOCAL_SAMPLE_LAS_URL)
      updatePointCloudData(loaded)
      setSourceLabel('sample.las (' + LOCAL_SAMPLE_LAS_URL + ')')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load sample LAS.'
      setLoadError(message)
      updatePointCloudData(null)
      setSourceLabel(null)
    } finally {
      setLoading(false)
    }
  }, [updatePointCloudData])

  const handleLoadPcdFile = useCallback(
    async (file: File) => {
      try {
        setLoading(true)
        setLoadingLabel('Loading PCD file: ' + file.name)
        setLoadError(null)
        const buffer = await file.arrayBuffer()
        const loaded = await loadPcdFromArrayBuffer(buffer)
        updatePointCloudData(loaded)
        setSourceLabel(file.name)
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to load PCD file.'
        setLoadError(message)
        updatePointCloudData(null)
        setSourceLabel(null)
      } finally {
        setLoading(false)
      }
    },
    [updatePointCloudData],
  )

  const handleLoadLasFile = useCallback(
    async (file: File) => {
      try {
        setLoading(true)
        setLoadingLabel('Loading LAS file: ' + file.name)
        setLoadError(null)
        const buffer = await file.arrayBuffer()
        const loaded = await loadLasFromArrayBuffer(buffer)
        updatePointCloudData(loaded)
        setSourceLabel(file.name)
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to load LAS file.'
        setLoadError(message)
        updatePointCloudData(null)
        setSourceLabel(null)
      } finally {
        setLoading(false)
      }
    },
    [updatePointCloudData],
  )

  const handleLoadSampleAnnotations = useCallback(() => {
    try {
      const parsed = parseAnnotationYaml(SAMPLE_ANNOTATIONS_YAML)
      setAnnotations(parsed)
      setAnnotationError(null)
      setAnnotationsVisible(true)
      setSelectedAnnotationId(null)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load sample annotation YAML.'
      setAnnotationError(message)
      setAnnotations([])
      setSelectedAnnotationId(null)
    }
  }, [])

  const handleToggleAnnotations = useCallback(() => {
    setAnnotationsVisible((prev) => {
      if (prev) {
        setSelectedAnnotationId(null)
      }
      return prev === false
    })
  }, [])

  const handleSelectAnnotationFromSidebar = useCallback((annotationId: string) => {
    setSelectedAnnotationId(annotationId)
    setFocusRequestNonce((prev) => prev + 1)
  }, [])

  useEffect(() => {
    if (selectedAnnotationId === null) {
      return
    }

    const stillExists = annotations.some((annotation) => annotation.id === selectedAnnotationId)
    if (stillExists === false) {
      setSelectedAnnotationId(null)
    }
  }, [annotations, selectedAnnotationId])

  const selectedAnnotation = useMemo(
    () => annotations.find((annotation) => annotation.id === selectedAnnotationId) ?? null,
    [annotations, selectedAnnotationId],
  )

  const focusRequest = useMemo(() => {
    if (selectedAnnotationId === null) {
      return null
    }

    return {
      annotationId: selectedAnnotationId,
      nonce: focusRequestNonce,
    }
  }, [selectedAnnotationId, focusRequestNonce])

  return (
    <div className='app-shell'>
      <Toolbar
        onResetView={resetView}
        onLoadSamplePcd={handleLoadSamplePcd}
        onLoadSampleLas={handleLoadSampleLas}
        onLoadPcdFile={handleLoadPcdFile}
        onLoadLasFile={handleLoadLasFile}
        onLoadSampleAnnotations={handleLoadSampleAnnotations}
        onToggleAnnotations={handleToggleAnnotations}
        annotationsVisible={annotationsVisible}
        onDisplayModeChange={setDisplayMode}
        onPointSizeChange={setPointSize}
        onMonoColorChange={setMonoColor}
        displayMode={displayMode}
        modeAvailability={modeAvailability}
        pointSize={pointSize}
        monoColor={monoColor}
        loading={loading}
        loadingLabel={loadingLabel}
      />
      <main className='content-layout'>
        <ThreeViewer
          pointCloudData={pointCloudData}
          annotations={annotations}
          annotationsVisible={annotationsVisible}
          displayMode={displayMode}
          pointSize={pointSize}
          monoColor={monoColor}
          selectedAnnotationId={selectedAnnotationId}
          focusRequest={focusRequest}
          onAnnotationSelect={setSelectedAnnotationId}
          onResetViewReady={handleResetViewReady}
        />
        <Sidebar
          sourceLabel={sourceLabel}
          annotationCount={annotations.length}
          annotationsVisible={annotationsVisible}
          annotationError={annotationError}
          annotations={annotations}
          selectedAnnotation={selectedAnnotation}
          selectedAnnotationId={selectedAnnotationId}
          onSelectAnnotation={handleSelectAnnotationFromSidebar}
          pointCount={pointCloudData?.pointCount ?? 0}
          sourcePointCount={pointCloudData?.sourcePointCount ?? 0}
          sampled={pointCloudData?.sampled ?? false}
          sampleStep={pointCloudData?.sampleStep ?? 1}
          hasRGB={pointCloudData?.attributes.hasRGB ?? false}
          hasIntensity={pointCloudData?.attributes.hasIntensity ?? false}
          displayMode={displayMode}
          loadError={loadError}
        />
      </main>
    </div>
  )
}
