import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { Annotation } from '../../../types/annotation'
import type { PointCloudData } from '../../../types/pointCloud'
import {
  createPointCloudObject,
  updatePointCloudObjectStyle,
} from '../lib/createPointCloudObject'
import type { DisplayMode } from '../lib/displayMode'

type AnnotationFocusRequest = {
  annotationId: string
  nonce: number
}

type ThreeViewerProps = {
  pointCloudData: PointCloudData | null
  annotations: Annotation[]
  annotationsVisible: boolean
  annotationPlacementMode: boolean
  displayMode: DisplayMode
  pointSize: number
  monoColor: string
  selectedAnnotationId: string | null
  focusRequest: AnnotationFocusRequest | null
  onAnnotationSelect: (annotationId: string | null) => void
  onAnnotationCreate: (position: { x: number; y: number; z: number }) => void
  onResetViewReady: (resetView: (() => void) | null) => void
}

const DEFAULT_CAMERA_POSITION = new THREE.Vector3(4, 4, 4)
const ANNOTATION_MARKER_BASE = '#ff5f5f'
const ANNOTATION_MARKER_BASE_EMISSIVE = '#8f1f1f'
const ANNOTATION_MARKER_SELECTED = '#ffd166'
const ANNOTATION_MARKER_SELECTED_EMISSIVE = '#a66300'

function fitCameraToData(camera: THREE.PerspectiveCamera, controls: OrbitControls, data: PointCloudData) {
  const bounds = data.bounds
  if (bounds === undefined) {
    return
  }

  const min = new THREE.Vector3(...bounds.min)
  const max = new THREE.Vector3(...bounds.max)
  const center = new THREE.Vector3().addVectors(min, max).multiplyScalar(0.5)
  const size = new THREE.Vector3().subVectors(max, min)
  const radius = Math.max(size.length() * 0.5, 1)

  camera.position.copy(center.clone().add(new THREE.Vector3(1, 1, 1).normalize().multiplyScalar(radius * 2.2)))
  controls.target.copy(center)
  camera.near = Math.max(radius / 100, 0.01)
  camera.far = Math.max(radius * 20, 100)
  camera.updateProjectionMatrix()
  controls.update()
}

function applyAnnotationMarkerStyle(marker: THREE.Mesh, selected: boolean) {
  const material = marker.material
  if (material instanceof THREE.MeshStandardMaterial === false) {
    return
  }

  material.color.set(selected ? ANNOTATION_MARKER_SELECTED : ANNOTATION_MARKER_BASE)
  material.emissive.set(selected ? ANNOTATION_MARKER_SELECTED_EMISSIVE : ANNOTATION_MARKER_BASE_EMISSIVE)
}

export function ThreeViewer({
  pointCloudData,
  annotations,
  annotationsVisible,
  annotationPlacementMode,
  displayMode,
  pointSize,
  monoColor,
  selectedAnnotationId,
  focusRequest,
  onAnnotationSelect,
  onAnnotationCreate,
  onResetViewReady,
}: ThreeViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const pointsRef = useRef<THREE.Points | null>(null)
  const annotationGroupRef = useRef<THREE.Group | null>(null)
  const annotationMarkerByIdRef = useRef<Map<string, THREE.Mesh>>(new Map())
  const lastFittedDataRef = useRef<PointCloudData | null>(null)
  const pointSizeRef = useRef(pointSize)
  const annotationsVisibleRef = useRef(annotationsVisible)
  const annotationPlacementModeRef = useRef(annotationPlacementMode)
  const onAnnotationCreateRef = useRef(onAnnotationCreate)
  const styleOptionsRef = useRef({
    mode: displayMode,
    pointSize,
    monoColor,
  })

  useEffect(() => {
    pointSizeRef.current = pointSize
  }, [pointSize])

  useEffect(() => {
    annotationsVisibleRef.current = annotationsVisible
  }, [annotationsVisible])

  useEffect(() => {
    annotationPlacementModeRef.current = annotationPlacementMode
  }, [annotationPlacementMode])

  useEffect(() => {
    onAnnotationCreateRef.current = onAnnotationCreate
  }, [onAnnotationCreate])

  useEffect(() => {
    styleOptionsRef.current = {
      mode: displayMode,
      pointSize,
      monoColor,
    }
  }, [displayMode, pointSize, monoColor])

  useEffect(() => {
    const mountNode = mountRef.current
    if (mountNode === null) {
      return
    }

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#0f1724')

    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 2000)
    camera.position.copy(DEFAULT_CAMERA_POSITION)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.domElement.classList.add('viewer-canvas')
    mountNode.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.target.set(0, 0, 0)

    const gridHelper = new THREE.GridHelper(10, 20, '#35507d', '#273752')
    scene.add(gridHelper)

    const axesHelper = new THREE.AxesHelper(2)
    scene.add(axesHelper)

    const hemiLight = new THREE.HemisphereLight('#c8dcff', '#203042', 1.2)
    scene.add(hemiLight)

    const raycaster = new THREE.Raycaster()
    const centerNdc = new THREE.Vector2(0, 0)
    let lastPointerButton: number | null = null
    let pointerDown: { x: number; y: number; button: number } | null = null

    const getWorldPositionFromClientPoint = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) {
        return null
      }

      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1
      const ndcY = -(((clientY - rect.top) / rect.height) * 2 - 1)
      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera)

      const points = pointsRef.current
      if (points !== null) {
        raycaster.params.Points = {
          threshold: Math.max(0.05, pointSizeRef.current * 3),
        }
        const intersects = raycaster.intersectObject(points, false)
        if (intersects.length > 0) {
          return intersects[0].point.clone()
        }
      }

      const distanceToTarget = camera.position.distanceTo(controls.target)
      return camera.position.clone().add(raycaster.ray.direction.clone().multiplyScalar(distanceToTarget))
    }

    const pickAnnotationAtClientPoint = (clientX: number, clientY: number) => {
      const group = annotationGroupRef.current
      if (group === null || annotationsVisibleRef.current === false) {
        return null
      }

      const rect = renderer.domElement.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) {
        return null
      }

      const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1
      const ndcY = -(((clientY - rect.top) / rect.height) * 2 - 1)

      raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera)
      const intersects = raycaster.intersectObjects(group.children, true)

      for (const hit of intersects) {
        const object = hit.object
        if (object instanceof THREE.Mesh === false) {
          continue
        }

        const annotationId = object.userData.annotationId
        if (typeof annotationId === 'string') {
          return annotationId
        }
      }

      return null
    }

    const recenterOrbitTargetFromScreenCenter = () => {
      const points = pointsRef.current
      if (points === null) {
        return
      }

      raycaster.params.Points = {
        threshold: Math.max(0.05, pointSizeRef.current * 3),
      }
      raycaster.setFromCamera(centerNdc, camera)

      const intersects = raycaster.intersectObject(points, false)
      if (intersects.length > 0) {
        controls.target.copy(intersects[0].point)
        controls.update()
        return
      }

      const distanceToTarget = camera.position.distanceTo(controls.target)
      const fallbackTarget = camera.position
        .clone()
        .add(raycaster.ray.direction.clone().multiplyScalar(distanceToTarget))
      controls.target.copy(fallbackTarget)
      controls.update()
    }

    const handlePointerDown = (event: PointerEvent) => {
      lastPointerButton = event.button
      pointerDown = {
        x: event.clientX,
        y: event.clientY,
        button: event.button,
      }
    }

    const handlePointerUp = (event: PointerEvent) => {
      const down = pointerDown
      pointerDown = null
      if (down === null || down.button !== 0 || event.button !== 0) {
        return
      }

      const moveDistance = Math.hypot(event.clientX - down.x, event.clientY - down.y)
      if (moveDistance > 4) {
        return
      }

      if (annotationPlacementModeRef.current) {
        const position = getWorldPositionFromClientPoint(event.clientX, event.clientY)
        if (position !== null) {
          onAnnotationCreateRef.current({
            x: position.x,
            y: position.y,
            z: position.z,
          })
        }
        return
      }

      const selectedId = pickAnnotationAtClientPoint(event.clientX, event.clientY)
      onAnnotationSelect(selectedId)
    }

    const handleControlStart = () => {
      if (lastPointerButton === 0) {
        recenterOrbitTargetFromScreenCenter()
      }
      lastPointerButton = null
    }

    renderer.domElement.addEventListener('pointerdown', handlePointerDown)
    renderer.domElement.addEventListener('pointerup', handlePointerUp)
    controls.addEventListener('start', handleControlStart)

    const resetView = () => {
      camera.position.copy(DEFAULT_CAMERA_POSITION)
      controls.target.set(0, 0, 0)
      controls.update()
    }
    onResetViewReady(resetView)

    const resize = () => {
      const width = Math.max(1, mountNode.clientWidth)
      const height = Math.max(1, mountNode.clientHeight)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(mountNode)
    resize()

    renderer.setAnimationLoop(() => {
      controls.update()
      renderer.render(scene, camera)
    })

    sceneRef.current = scene
    cameraRef.current = camera
    controlsRef.current = controls

    return () => {
      onResetViewReady(null)
      resizeObserver.disconnect()
      renderer.setAnimationLoop(null)
      controls.removeEventListener('start', handleControlStart)
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown)
      renderer.domElement.removeEventListener('pointerup', handlePointerUp)
      controls.dispose()
      renderer.dispose()

      if (pointsRef.current) {
        scene.remove(pointsRef.current)
        pointsRef.current.geometry.dispose()
        ;(pointsRef.current.material as THREE.Material).dispose()
        pointsRef.current = null
      }

      if (annotationGroupRef.current) {
        scene.remove(annotationGroupRef.current)
        annotationGroupRef.current.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose()
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose())
            } else {
              obj.material.dispose()
            }
          }
        })
        annotationGroupRef.current = null
      }

      annotationMarkerByIdRef.current.clear()

      if (renderer.domElement.parentNode === mountNode) {
        mountNode.removeChild(renderer.domElement)
      }

      scene.clear()
      sceneRef.current = null
      cameraRef.current = null
      controlsRef.current = null
      lastFittedDataRef.current = null
    }
  }, [onAnnotationSelect, onResetViewReady])

  useEffect(() => {
    const scene = sceneRef.current
    const camera = cameraRef.current
    const controls = controlsRef.current

    if (scene === null || camera === null || controls === null) {
      return
    }

    if (pointsRef.current) {
      scene.remove(pointsRef.current)
      pointsRef.current.geometry.dispose()
      ;(pointsRef.current.material as THREE.Material).dispose()
      pointsRef.current = null
    }

    if (pointCloudData === null) {
      lastFittedDataRef.current = null
      return
    }

    const points = createPointCloudObject(pointCloudData, styleOptionsRef.current)
    scene.add(points)
    pointsRef.current = points

    if (lastFittedDataRef.current !== pointCloudData) {
      fitCameraToData(camera, controls, pointCloudData)
      lastFittedDataRef.current = pointCloudData
    }
  }, [pointCloudData])

  useEffect(() => {
    if (pointCloudData === null) {
      return
    }

    const points = pointsRef.current
    if (points === null) {
      return
    }

    updatePointCloudObjectStyle(points, pointCloudData, {
      mode: displayMode,
      pointSize,
      monoColor,
    })
  }, [pointCloudData, displayMode, pointSize, monoColor])

  useEffect(() => {
    const scene = sceneRef.current
    if (scene === null) {
      return
    }

    if (annotationGroupRef.current) {
      scene.remove(annotationGroupRef.current)
      annotationGroupRef.current.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose()
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose())
          } else {
            obj.material.dispose()
          }
        }
      })
      annotationGroupRef.current = null
    }

    annotationMarkerByIdRef.current.clear()

    if (annotationsVisible === false || annotations.length === 0) {
      return
    }

    const group = new THREE.Group()
    const geometry = new THREE.SphereGeometry(0.08, 12, 12)
    const markerById = new Map<string, THREE.Mesh>()

    for (const annotation of annotations) {
      const material = new THREE.MeshStandardMaterial({
        color: ANNOTATION_MARKER_BASE,
        emissive: ANNOTATION_MARKER_BASE_EMISSIVE,
      })

      const marker = new THREE.Mesh(geometry.clone(), material)
      marker.position.set(annotation.position.x, annotation.position.y, annotation.position.z)
      marker.name = 'annotation-marker:' + annotation.id
      marker.userData.annotationId = annotation.id
      applyAnnotationMarkerStyle(marker, annotation.id === selectedAnnotationId)
      markerById.set(annotation.id, marker)
      group.add(marker)
    }

    group.name = 'annotation-markers'
    scene.add(group)
    annotationGroupRef.current = group
    annotationMarkerByIdRef.current = markerById
  }, [annotations, annotationsVisible, selectedAnnotationId])

  useEffect(() => {
    for (const [annotationId, marker] of annotationMarkerByIdRef.current.entries()) {
      applyAnnotationMarkerStyle(marker, annotationId === selectedAnnotationId)
    }
  }, [selectedAnnotationId])

  useEffect(() => {
    if (focusRequest === null) {
      return
    }

    const camera = cameraRef.current
    const controls = controlsRef.current
    if (camera === null || controls === null) {
      return
    }

    const annotation = annotations.find((item) => item.id === focusRequest.annotationId)
    if (annotation === undefined) {
      return
    }

    const nextTarget = new THREE.Vector3(annotation.position.x, annotation.position.y, annotation.position.z)
    const offset = camera.position.clone().sub(controls.target)

    if (offset.lengthSq() < 1e-6) {
      offset.set(2, 2, 2)
    }

    controls.target.copy(nextTarget)
    camera.position.copy(nextTarget.clone().add(offset))
    controls.update()
  }, [annotations, focusRequest])

  return (
    <section className='viewer-panel' aria-label='Point cloud viewer'>
      <div
        ref={mountRef}
        className='viewer-canvas-container'
        data-point-count={pointCloudData?.pointCount ?? 0}
        data-annotation-count={annotationsVisible ? annotations.length : 0}
        data-selected-annotation-id={selectedAnnotationId ?? ''}
      />
    </section>
  )
}
