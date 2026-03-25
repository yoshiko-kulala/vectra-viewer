import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Toolbar } from '../components/Toolbar'
import { Sidebar } from '../components/Sidebar'
import { parseAnnotationYaml, serializeAnnotationYaml } from '../features/annotations/annotationYaml'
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
  const [annotationPlacementMode, setAnnotationPlacementMode] = useState(false)
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null)
  const [focusRequestNonce, setFocusRequestNonce] = useState(0)
  const [displayMode, setDisplayMode] = useState<DisplayMode>('mono')
  const [pointSize, setPointSize] = useState(0.04)
  const [monoColor, setMonoColor] = useState('#8ec5ff')
  const [sidebarWidth, setSidebarWidth] = useState(320)
  const sidebarWidthRef = useRef(sidebarWidth)

  const modeAvailability = useMemo(() => getModeAvailability(pointCloudData), [pointCloudData])

  useEffect(() => {
    sidebarWidthRef.current = sidebarWidth
  }, [sidebarWidth])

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

  const handleTogglePlacementMode = useCallback(() => {
    setAnnotationPlacementMode((prev) => prev === false)
  }, [])

  const handleSelectAnnotationFromSidebar = useCallback((annotationId: string) => {
    setSelectedAnnotationId(annotationId)
    setFocusRequestNonce((prev) => prev + 1)
  }, [])

  const handleAnnotationCreate = useCallback(
    (position: { x: number; y: number; z: number }) => {
      let nextIndex = 1
      const prefix = 'added_'

      for (const annotation of annotations) {
        if (annotation.id.startsWith(prefix) === false) {
          continue
        }

        const parsed = Number(annotation.id.slice(prefix.length))
        if (Number.isFinite(parsed)) {
          nextIndex = Math.max(nextIndex, parsed + 1)
        }
      }

      const createdId = prefix + String(nextIndex).padStart(3, '0')

      setAnnotations((prev) => [
        ...prev,
        {
          id: createdId,
          title: 'New Annotation ' + String(nextIndex).padStart(3, '0'),
          description: 'Created from viewer click.',
          position,
        },
      ])

      setAnnotationsVisible(true)
    },
    [annotations],
  )

  const handleUpdateAnnotation = useCallback(
    (
      annotationId: string,
      updates: Partial<Pick<Annotation, 'title' | 'description' | 'attachment'>>,
    ) => {
      setAnnotations((prev) =>
        prev.map((annotation) =>
          annotation.id === annotationId
            ? {
                ...annotation,
                ...updates,
              }
            : annotation,
        ),
      )
      setAnnotationError(null)
    },
    [],
  )

  const handleDeleteAnnotation = useCallback(
    (annotationId: string) => {
      setAnnotations((prev) => prev.filter((annotation) => annotation.id !== annotationId))
      setAnnotationError(null)

      if (selectedAnnotationId === annotationId) {
        setSelectedAnnotationId(null)
      }
    },
    [selectedAnnotationId],
  )

  const downloadYamlFile = useCallback((yamlText: string) => {
    const blob = new Blob([yamlText], { type: 'text/yaml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'annotations.yaml'
    link.style.display = 'none'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }, [])

  const handleExportAnnotations = useCallback(() => {
    try {
      const yamlText = serializeAnnotationYaml(annotations)
      downloadYamlFile(yamlText)
      setAnnotationError(null)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to export annotations YAML.'
      setAnnotationError(message)
    }
  }, [annotations, downloadYamlFile])

  const handleSaveAnnotations = useCallback(async () => {
    try {
      const yamlText = serializeAnnotationYaml(annotations)
      const savePicker = (window as { showSaveFilePicker?: unknown }).showSaveFilePicker

      if (typeof savePicker !== 'function') {
        downloadYamlFile(yamlText)
        setAnnotationError(null)
        return
      }

      const fileHandle = await (
        savePicker as (options: {
          suggestedName: string
          types: Array<{ description: string; accept: Record<string, string[]> }>
        }) => Promise<{
          createWritable: () => Promise<{
            write: (data: string) => Promise<void>
            close: () => Promise<void>
          }>
        }>
      )({
        suggestedName: 'annotations.yaml',
        types: [
          {
            description: 'YAML file',
            accept: { 'application/yaml': ['.yaml', '.yml'], 'text/yaml': ['.yaml', '.yml'] },
          },
        ],
      })

      const writable = await fileHandle.createWritable()
      await writable.write(yamlText)
      await writable.close()
      setAnnotationError(null)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return
      }

      const message = error instanceof Error ? error.message : 'Failed to save annotations YAML.'
      setAnnotationError(message)
    }
  }, [annotations, downloadYamlFile])

  const handleSidebarResizeStart = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    const startX = event.clientX
    const startWidth = sidebarWidthRef.current

    const minWidth = 260
    const maxWidth = Math.max(360, Math.floor(window.innerWidth * 0.6))

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const delta = startX - moveEvent.clientX
      const nextWidth = Math.min(maxWidth, Math.max(minWidth, startWidth + delta))
      setSidebarWidth(nextWidth)
    }

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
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
        onTogglePlacementMode={handleTogglePlacementMode}
        annotationPlacementMode={annotationPlacementMode}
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
      <main
        className='content-layout'
        style={{ '--sidebar-width': sidebarWidth + 'px' } as React.CSSProperties}
      >
        <ThreeViewer
          pointCloudData={pointCloudData}
          annotations={annotations}
          annotationsVisible={annotationsVisible}
          annotationPlacementMode={annotationPlacementMode}
          displayMode={displayMode}
          pointSize={pointSize}
          monoColor={monoColor}
          selectedAnnotationId={selectedAnnotationId}
          focusRequest={focusRequest}
          onAnnotationSelect={setSelectedAnnotationId}
          onAnnotationCreate={handleAnnotationCreate}
          onResetViewReady={handleResetViewReady}
        />
        <div
          className='sidebar-resizer'
          role='separator'
          aria-label='Resize sidebar'
          aria-orientation='vertical'
          onPointerDown={handleSidebarResizeStart}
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
          onUpdateAnnotation={handleUpdateAnnotation}
          onDeleteAnnotation={handleDeleteAnnotation}
          onExportAnnotations={handleExportAnnotations}
          onSaveAnnotations={handleSaveAnnotations}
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
