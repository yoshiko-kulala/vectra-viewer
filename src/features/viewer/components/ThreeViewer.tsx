import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import type { Annotation } from '../../../types/annotation'
import type { PointCloudData, PointCloudLodLevel } from '../../../types/pointCloud'
import type { PointCloudSpatialChunk } from '../../../types/pointCloud'
import { readGamepadFlightInput, type GamepadMapping } from '../../gamepad/gamepad'
import { createPointCloudObject, updatePointCloudObjectStyle } from '../lib/createPointCloudObject'
import type { DisplayMode } from '../lib/displayMode'
import { applyLocalFlightRotation } from '../lib/flightRotation'
import { distanceSquaredToChunk, sphereIntersectsChunk } from '../lib/spatialChunks'

type AnnotationFocusRequest = {
  annotationId: string
  nonce: number
}

type ThreeViewerProps = {
  pointCloudData: PointCloudData | null
  annotations: Annotation[]
  annotationsVisible: boolean
  annotationPlacementMode: boolean
  keyboardFlightMode: boolean
  gamepadIndex: number | null
  gamepadMapping: GamepadMapping
  displayMode: DisplayMode
  pointSize: number
  monoColor: string
  selectedAnnotationId: string | null
  focusRequest: AnnotationFocusRequest | null
  onAnnotationSelect: (annotationId: string | null) => void
  onAnnotationCreate: (position: { x: number; y: number; z: number }) => void
  onRenderedPointStatsChange: (stats: {
    pointCount: number
    sampled: boolean
    sampleStep: number
    fps: number | null
  }) => void
  onResetViewReady: (resetView: (() => void) | null) => void
}

const DEFAULT_CAMERA_POSITION = new THREE.Vector3(4, 4, 4)
const ANNOTATION_MARKER_BASE = '#ff5f5f'
const ANNOTATION_MARKER_BASE_EMISSIVE = '#8f1f1f'
const ANNOTATION_MARKER_SELECTED = '#ffd166'
const ANNOTATION_MARKER_SELECTED_EMISSIVE = '#a66300'
const KEYBOARD_FLIGHT_MIN_SPEED = 0.8
const KEYBOARD_FLIGHT_SPEED_FACTOR = 0.28
const KEYBOARD_FLIGHT_ROTATION_SPEED = 1.8
const KEYBOARD_FLIGHT_TARGET_DISTANCE = 10
const MAX_LOCAL_DETAIL_POINTS = 300_000

function isEditableKeyboardTarget(target: EventTarget | null): boolean {
  if (target instanceof HTMLElement === false) {
    return false
  }

  const tagName = target.tagName.toLowerCase()
  return (
    target.isContentEditable ||
    tagName === 'input' ||
    tagName === 'textarea' ||
    tagName === 'select'
  )
}

function isFlightControlCode(code: string): boolean {
  return (
    code === 'KeyW' ||
    code === 'KeyA' ||
    code === 'KeyS' ||
    code === 'KeyD' ||
    code === 'KeyQ' ||
    code === 'KeyE' ||
    code === 'ArrowUp' ||
    code === 'ArrowDown' ||
    code === 'ShiftLeft' ||
    code === 'ShiftRight'
  )
}

function fitCameraToData(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  data: PointCloudData,
) {
  const bounds = data.bounds
  if (bounds === undefined) {
    return
  }

  const min = new THREE.Vector3(...bounds.min)
  const max = new THREE.Vector3(...bounds.max)
  const center = new THREE.Vector3().addVectors(min, max).multiplyScalar(0.5)
  const size = new THREE.Vector3().subVectors(max, min)
  const radius = Math.max(size.length() * 0.5, 1)

  camera.position.copy(
    center.clone().add(new THREE.Vector3(1, 1, 1).normalize().multiplyScalar(radius * 2.2)),
  )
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
  material.emissive.set(
    selected ? ANNOTATION_MARKER_SELECTED_EMISSIVE : ANNOTATION_MARKER_BASE_EMISSIVE,
  )
}

function resolveLodLevels(data: PointCloudData): PointCloudLodLevel[] {
  if (Array.isArray(data.lodLevels) && data.lodLevels.length > 0) {
    return data.lodLevels
  }

  return [
    {
      id: 'base',
      positions: data.positions,
      colors: data.colors,
      intensity: data.intensity,
      pointCount: data.pointCount,
      sampled: data.sampled ?? false,
      sampleStep: data.sampleStep ?? 1,
    },
  ]
}

function toRenderableData(base: PointCloudData, level: PointCloudLodLevel): PointCloudData {
  return {
    ...base,
    positions: level.positions,
    colors: level.colors,
    intensity: level.intensity,
    pointCount: level.pointCount,
    sampled: level.sampled,
    sampleStep: level.sampleStep,
  }
}

function getBoundsRadius(bounds: PointCloudData['bounds']): number {
  if (bounds === undefined) {
    return 1
  }

  const min = new THREE.Vector3(...bounds.min)
  const max = new THREE.Vector3(...bounds.max)
  const size = new THREE.Vector3().subVectors(max, min)
  return Math.max(size.length() * 0.5, 1)
}

export function ThreeViewer({
  pointCloudData,
  annotations,
  annotationsVisible,
  annotationPlacementMode,
  keyboardFlightMode,
  gamepadIndex,
  gamepadMapping,
  displayMode,
  pointSize,
  monoColor,
  selectedAnnotationId,
  focusRequest,
  onAnnotationSelect,
  onAnnotationCreate,
  onRenderedPointStatsChange,
  onResetViewReady,
}: ThreeViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const sceneRef = useRef<THREE.Scene | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const pointsRef = useRef<THREE.Points | null>(null)
  const localDetailGroupRef = useRef<THREE.Group | null>(null)
  const annotationGroupRef = useRef<THREE.Group | null>(null)
  const annotationMarkerByIdRef = useRef<Map<string, THREE.Mesh>>(new Map())
  const lastFittedDataRef = useRef<PointCloudData | null>(null)
  const pointSizeRef = useRef(pointSize)
  const annotationsVisibleRef = useRef(annotationsVisible)
  const annotationPlacementModeRef = useRef(annotationPlacementMode)
  const keyboardFlightModeRef = useRef(keyboardFlightMode)
  const gamepadIndexRef = useRef(gamepadIndex)
  const gamepadMappingRef = useRef(gamepadMapping)
  const pressedFlightKeysRef = useRef<Set<string>>(new Set())
  const onAnnotationCreateRef = useRef(onAnnotationCreate)
  const onRenderedPointStatsChangeRef = useRef(onRenderedPointStatsChange)
  const pointCloudDataRef = useRef<PointCloudData | null>(pointCloudData)
  const activeLodIndexRef = useRef(0)
  const currentRenderDataRef = useRef<PointCloudData | null>(null)
  const renderPointCloudRef = useRef<((fitCamera: boolean) => void) | null>(null)
  const styleOptionsRef = useRef({
    mode: displayMode,
    pointSize,
    monoColor,
  })
  const interactionActiveRef = useRef(false)
  const flightInputActiveRef = useRef(false)
  const localDetailPointCountRef = useRef(0)
  const fpsRef = useRef<number | null>(null)
  const lastFrameTimeRef = useRef<number | null>(null)
  const fpsFrameCounterRef = useRef(0)
  const fpsWindowStartRef = useRef<number | null>(null)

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
    keyboardFlightModeRef.current = keyboardFlightMode
    if (keyboardFlightMode === false) {
      pressedFlightKeysRef.current.clear()
      flightInputActiveRef.current = false
      interactionActiveRef.current = false
      const data = pointCloudDataRef.current
      if (data) {
        activeLodIndexRef.current = Math.max(0, resolveLodLevels(data).length - 1)
        renderPointCloudRef.current?.(false)
      }
    }

    const controls = controlsRef.current
    if (controls) {
      controls.enabled = keyboardFlightMode === false
    }
  }, [keyboardFlightMode])

  useEffect(() => {
    gamepadIndexRef.current = gamepadIndex
  }, [gamepadIndex])

  useEffect(() => {
    gamepadMappingRef.current = gamepadMapping
  }, [gamepadMapping])

  useEffect(() => {
    onAnnotationCreateRef.current = onAnnotationCreate
  }, [onAnnotationCreate])

  useEffect(() => {
    onRenderedPointStatsChangeRef.current = onRenderedPointStatsChange
  }, [onRenderedPointStatsChange])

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
    controls.enabled = keyboardFlightModeRef.current === false
    controls.target.set(0, 0, 0)

    const gridHelper = new THREE.GridHelper(10, 20, '#35507d', '#273752')
    scene.add(gridHelper)

    const axesHelper = new THREE.AxesHelper(2)
    scene.add(axesHelper)

    const hemiLight = new THREE.HemisphereLight('#c8dcff', '#203042', 1.2)
    scene.add(hemiLight)

    const raycaster = new THREE.Raycaster()
    const centerNdc = new THREE.Vector2(0, 0)
    const forwardVector = new THREE.Vector3()
    const rightVector = new THREE.Vector3()
    const movementVector = new THREE.Vector3()
    let lastPointerButton: number | null = null
    let pointerDown: { x: number; y: number; button: number } | null = null

    const disposeLocalDetailGroup = () => {
      const group = localDetailGroupRef.current
      if (group === null) return
      scene.remove(group)
      group.children.forEach((child) => {
        if (child instanceof THREE.Points) {
          child.geometry.dispose()
          const materials = Array.isArray(child.material) ? child.material : [child.material]
          materials.forEach((material) => material.dispose())
        }
      })
      localDetailGroupRef.current = null
      localDetailPointCountRef.current = 0
      mountNode.dataset.localDetailChunks = '0'
      mountNode.dataset.localDetailPointCount = '0'
    }

    const createLocalDetailGroup = (data: PointCloudData) => {
      disposeLocalDetailGroup()
      if (!data.spatialChunks || data.spatialChunks.length === 0) return

      const group = new THREE.Group()
      group.name = 'local-high-density-detail'
      for (const chunk of data.spatialChunks) {
        const chunkData: PointCloudData = {
          positions: chunk.positions,
          colors: chunk.colors,
          intensity: chunk.intensity,
          pointCount: chunk.pointCount,
          bounds: chunk.bounds,
          attributes: data.attributes,
        }
        const points = createPointCloudObject(chunkData, styleOptionsRef.current)
        points.name = `local-detail-${chunk.id}`
        points.visible = false
        points.userData.spatialChunk = chunk
        group.add(points)
      }
      scene.add(group)
      localDetailGroupRef.current = group
      mountNode.dataset.localDetailChunks = String(group.children.length)
    }

    const updateLocalDetailVisibility = () => {
      const group = localDetailGroupRef.current
      const data = pointCloudDataRef.current
      if (group === null || data === null || interactionActiveRef.current === false) {
        if (group) group.visible = false
        localDetailPointCountRef.current = 0
        mountNode.dataset.localDetailPointCount = '0'
        return
      }

      group.visible = true
      const localRadius = Math.max(getBoundsRadius(data.bounds) * 0.12, camera.near * 20, 2)
      let visiblePointCount = 0
      const candidates: Array<{
        child: THREE.Points
        chunk: PointCloudSpatialChunk
        distanceSquared: number
      }> = []
      for (const child of group.children) {
        if (child instanceof THREE.Points === false) continue
        const chunk = child.userData.spatialChunk as PointCloudSpatialChunk
        child.visible = false
        candidates.push({
          child,
          chunk,
          distanceSquared: distanceSquaredToChunk(camera.position, chunk),
        })
      }

      candidates.sort((a, b) => a.distanceSquared - b.distanceSquared)
      for (const candidate of candidates) {
        const insideLocalRadius = sphereIntersectsChunk(
          camera.position,
          localRadius,
          candidate.chunk,
        )
        if (insideLocalRadius === false && visiblePointCount > 0) break
        if (visiblePointCount >= MAX_LOCAL_DETAIL_POINTS) break
        candidate.child.visible = true
        visiblePointCount += candidate.chunk.pointCount
      }
      localDetailPointCountRef.current = visiblePointCount
      mountNode.dataset.localDetailPointCount = String(visiblePointCount)
    }

    const resolveNextLodIndex = (data: PointCloudData, currentIndex: number) => {
      const levels = resolveLodLevels(data)
      if (levels.length < 2) {
        return 0
      }

      const maxIndex = levels.length - 1
      if (interactionActiveRef.current) {
        return 0
      }

      const radius = getBoundsRadius(data.bounds)
      const distanceToTarget = camera.position.distanceTo(controls.target)
      const projectedRatio =
        (distanceToTarget * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5))) /
        Math.max(radius, 1e-6)

      let nextIndex = maxIndex
      for (let i = 0; i <= maxIndex; i += 1) {
        const coarseThreshold = 0.85 + (maxIndex - i) * 0.95
        if (projectedRatio >= coarseThreshold) {
          nextIndex = i
          break
        }
      }

      if (nextIndex > currentIndex && projectedRatio > 1.35 + (maxIndex - currentIndex) * 0.95) {
        return currentIndex
      }

      if (nextIndex < currentIndex && projectedRatio < 0.65 + (maxIndex - currentIndex) * 0.95) {
        return currentIndex
      }

      return nextIndex
    }

    const renderPointCloud = (fitCameraOnDataChange: boolean) => {
      const data = pointCloudDataRef.current

      if (pointsRef.current) {
        scene.remove(pointsRef.current)
        pointsRef.current.geometry.dispose()
        ;(pointsRef.current.material as THREE.Material).dispose()
        pointsRef.current = null
      }

      if (data === null) {
        disposeLocalDetailGroup()
        currentRenderDataRef.current = null
        lastFittedDataRef.current = null
        onRenderedPointStatsChangeRef.current({
          pointCount: 0,
          sampled: false,
          sampleStep: 1,
          fps: fpsRef.current,
        })
        return
      }

      const levels = resolveLodLevels(data)
      const maxIndex = Math.max(0, levels.length - 1)
      const lodIndex = Math.min(maxIndex, Math.max(0, activeLodIndexRef.current))
      activeLodIndexRef.current = lodIndex

      const level = levels[lodIndex]
      const renderData = toRenderableData(data, level)

      const points = createPointCloudObject(renderData, styleOptionsRef.current)
      scene.add(points)
      pointsRef.current = points
      currentRenderDataRef.current = renderData

      if (fitCameraOnDataChange && lastFittedDataRef.current !== data) {
        createLocalDetailGroup(data)
      }

      if (fitCameraOnDataChange && lastFittedDataRef.current !== data) {
        fitCameraToData(camera, controls, data)
        lastFittedDataRef.current = data
      }

      updateLocalDetailVisibility()

      onRenderedPointStatsChangeRef.current({
        pointCount: renderData.pointCount + localDetailPointCountRef.current,
        sampled: renderData.sampled ?? false,
        sampleStep: renderData.sampleStep ?? 1,
        fps: fpsRef.current,
      })
    }

    const syncLodWithCamera = (force: boolean) => {
      const data = pointCloudDataRef.current
      if (data === null) {
        return
      }

      const nextIndex = resolveNextLodIndex(data, activeLodIndexRef.current)
      updateLocalDetailVisibility()
      if (force === false && nextIndex === activeLodIndexRef.current) {
        return
      }

      activeLodIndexRef.current = nextIndex
      renderPointCloud(false)
    }

    renderPointCloudRef.current = renderPointCloud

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
      return camera.position
        .clone()
        .add(raycaster.ray.direction.clone().multiplyScalar(distanceToTarget))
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

    const updateFlightTarget = () => {
      camera.getWorldDirection(forwardVector)
      controls.target
        .copy(camera.position)
        .add(forwardVector.multiplyScalar(KEYBOARD_FLIGHT_TARGET_DISTANCE))
    }

    const applyFlightControls = (deltaSeconds: number) => {
      if (keyboardFlightModeRef.current === false) {
        return
      }

      const pressedKeys = pressedFlightKeysRef.current
      const selectedIndex = gamepadIndexRef.current
      const selectedGamepad =
        selectedIndex === null || typeof navigator.getGamepads !== 'function'
          ? null
          : (navigator.getGamepads()[selectedIndex] ?? null)
      const gamepadInput = readGamepadFlightInput(selectedGamepad, gamepadMappingRef.current)

      const keyboardMove = (pressedKeys.has('KeyW') ? 1 : 0) - (pressedKeys.has('KeyS') ? 1 : 0)
      const keyboardStrafe = (pressedKeys.has('KeyE') ? 1 : 0) - (pressedKeys.has('KeyQ') ? 1 : 0)
      const keyboardYaw = (pressedKeys.has('KeyA') ? 1 : 0) - (pressedKeys.has('KeyD') ? 1 : 0)
      const keyboardPitch =
        (pressedKeys.has('ArrowDown') ? 1 : 0) - (pressedKeys.has('ArrowUp') ? 1 : 0)
      const moveInput = THREE.MathUtils.clamp(keyboardMove + gamepadInput.move, -1, 1)
      const strafeInput = THREE.MathUtils.clamp(keyboardStrafe + gamepadInput.strafe, -1, 1)
      const yawInput = THREE.MathUtils.clamp(keyboardYaw + gamepadInput.yaw, -1, 1)
      const pitchInput = THREE.MathUtils.clamp(keyboardPitch + gamepadInput.pitch, -1, 1)
      const rollInput = gamepadInput.roll
      const hasInput =
        moveInput !== 0 ||
        strafeInput !== 0 ||
        yawInput !== 0 ||
        pitchInput !== 0 ||
        rollInput !== 0 ||
        gamepadInput.boost

      if (hasInput !== flightInputActiveRef.current) {
        flightInputActiveRef.current = hasInput
        interactionActiveRef.current = hasInput
        syncLodWithCamera(true)
      }
      if (hasInput === false) {
        updateFlightTarget()
        return
      }

      const fastMode =
        pressedKeys.has('ShiftLeft') || pressedKeys.has('ShiftRight') || gamepadInput.boost
      const radius = getBoundsRadius(pointCloudDataRef.current?.bounds)
      const moveSpeed =
        Math.max(KEYBOARD_FLIGHT_MIN_SPEED, radius * KEYBOARD_FLIGHT_SPEED_FACTOR) *
        (fastMode ? 3 : 1)
      const rotationSpeed = KEYBOARD_FLIGHT_ROTATION_SPEED * (fastMode ? 1.5 : 1)

      if (yawInput !== 0 || pitchInput !== 0 || rollInput !== 0) {
        applyLocalFlightRotation(
          camera.quaternion,
          yawInput * rotationSpeed * deltaSeconds,
          -pitchInput * rotationSpeed * deltaSeconds,
          rollInput * rotationSpeed * deltaSeconds,
        )
      }

      camera.getWorldDirection(forwardVector)
      movementVector.set(0, 0, 0)

      movementVector.addScaledVector(forwardVector, moveInput)
      rightVector.set(1, 0, 0).applyQuaternion(camera.quaternion)
      movementVector.addScaledVector(rightVector, strafeInput)

      if (movementVector.lengthSq() > 0) {
        const inputMagnitude = Math.min(1, Math.hypot(moveInput, strafeInput))
        camera.position.add(
          movementVector.normalize().multiplyScalar(moveSpeed * inputMagnitude * deltaSeconds),
        )
      }

      updateFlightTarget()
      syncLodWithCamera(false)
    }

    const handleFlightKeyDown = (event: KeyboardEvent) => {
      if (keyboardFlightModeRef.current === false || isEditableKeyboardTarget(event.target)) {
        return
      }

      if (isFlightControlCode(event.code) === false) {
        return
      }

      event.preventDefault()
      pressedFlightKeysRef.current.add(event.code)
    }

    const handleFlightKeyUp = (event: KeyboardEvent) => {
      if (isFlightControlCode(event.code) === false) {
        return
      }

      pressedFlightKeysRef.current.delete(event.code)
    }

    const handleWindowBlur = () => {
      pressedFlightKeysRef.current.clear()
      flightInputActiveRef.current = false
      interactionActiveRef.current = false
      syncLodWithCamera(true)
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (keyboardFlightModeRef.current) {
        return
      }

      lastPointerButton = event.button
      pointerDown = {
        x: event.clientX,
        y: event.clientY,
        button: event.button,
      }
    }

    const handlePointerUp = (event: PointerEvent) => {
      if (keyboardFlightModeRef.current) {
        return
      }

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
      if (keyboardFlightModeRef.current) {
        return
      }

      interactionActiveRef.current = true
      if (lastPointerButton === 0) {
        recenterOrbitTargetFromScreenCenter()
      }
      lastPointerButton = null
      syncLodWithCamera(true)
    }

    const handleControlChange = () => {
      if (keyboardFlightModeRef.current) {
        return
      }

      syncLodWithCamera(false)
    }

    const handleControlEnd = () => {
      if (keyboardFlightModeRef.current) {
        return
      }

      interactionActiveRef.current = false
      syncLodWithCamera(true)
    }

    renderer.domElement.addEventListener('pointerdown', handlePointerDown)
    renderer.domElement.addEventListener('pointerup', handlePointerUp)
    window.addEventListener('keydown', handleFlightKeyDown)
    window.addEventListener('keyup', handleFlightKeyUp)
    window.addEventListener('blur', handleWindowBlur)
    controls.addEventListener('start', handleControlStart)
    controls.addEventListener('change', handleControlChange)
    controls.addEventListener('end', handleControlEnd)

    const resetView = () => {
      camera.position.copy(DEFAULT_CAMERA_POSITION)
      controls.target.set(0, 0, 0)
      controls.update()
      syncLodWithCamera(true)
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
      const now = performance.now()
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now
        fpsWindowStartRef.current = now
        fpsFrameCounterRef.current = 0
      }

      const deltaSeconds =
        lastFrameTimeRef.current === null
          ? 0
          : Math.min((now - lastFrameTimeRef.current) / 1000, 0.05)
      lastFrameTimeRef.current = now

      if (keyboardFlightModeRef.current) {
        applyFlightControls(deltaSeconds)
      } else {
        controls.update()
      }
      renderer.render(scene, camera)

      fpsFrameCounterRef.current += 1
      const fpsWindowStart = fpsWindowStartRef.current ?? now
      const elapsed = now - fpsWindowStart
      if (elapsed >= 500) {
        fpsRef.current = Math.round((fpsFrameCounterRef.current * 1000) / elapsed)
        fpsFrameCounterRef.current = 0
        fpsWindowStartRef.current = now

        const renderData = currentRenderDataRef.current
        if (renderData) {
          onRenderedPointStatsChangeRef.current({
            pointCount: renderData.pointCount + localDetailPointCountRef.current,
            sampled: renderData.sampled ?? false,
            sampleStep: renderData.sampleStep ?? 1,
            fps: fpsRef.current,
          })
        }
      }
    })

    sceneRef.current = scene
    cameraRef.current = camera
    controlsRef.current = controls

    return () => {
      onResetViewReady(null)
      resizeObserver.disconnect()
      renderer.setAnimationLoop(null)
      controls.removeEventListener('start', handleControlStart)
      controls.removeEventListener('change', handleControlChange)
      controls.removeEventListener('end', handleControlEnd)
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown)
      renderer.domElement.removeEventListener('pointerup', handlePointerUp)
      window.removeEventListener('keydown', handleFlightKeyDown)
      window.removeEventListener('keyup', handleFlightKeyUp)
      window.removeEventListener('blur', handleWindowBlur)
      controls.dispose()
      renderer.dispose()

      if (pointsRef.current) {
        scene.remove(pointsRef.current)
        pointsRef.current.geometry.dispose()
        ;(pointsRef.current.material as THREE.Material).dispose()
        pointsRef.current = null
      }
      disposeLocalDetailGroup()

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
      currentRenderDataRef.current = null
      renderPointCloudRef.current = null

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
    pointCloudDataRef.current = pointCloudData
    activeLodIndexRef.current = 0
    interactionActiveRef.current = false
    flightInputActiveRef.current = false
    fpsRef.current = null
    lastFrameTimeRef.current = null
    fpsWindowStartRef.current = null
    fpsFrameCounterRef.current = 0
    renderPointCloudRef.current?.(true)
  }, [pointCloudData])

  useEffect(() => {
    if (pointCloudData === null) {
      return
    }

    const points = pointsRef.current
    const renderData = currentRenderDataRef.current
    if (points === null || renderData === null) {
      return
    }

    updatePointCloudObjectStyle(points, renderData, {
      mode: displayMode,
      pointSize,
      monoColor,
    })
    const detailGroup = localDetailGroupRef.current
    detailGroup?.children.forEach((child) => {
      if (child instanceof THREE.Points === false) return
      const chunk = child.userData.spatialChunk as PointCloudSpatialChunk
      updatePointCloudObjectStyle(
        child,
        {
          positions: chunk.positions,
          colors: chunk.colors,
          intensity: chunk.intensity,
          pointCount: chunk.pointCount,
          attributes: pointCloudData.attributes,
        },
        { mode: displayMode, pointSize, monoColor },
      )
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

    const nextTarget = new THREE.Vector3(
      annotation.position.x,
      annotation.position.y,
      annotation.position.z,
    )
    const offset = camera.position.clone().sub(controls.target)

    if (offset.lengthSq() < 1e-6) {
      offset.set(2, 2, 2)
    }

    controls.target.copy(nextTarget)
    camera.position.copy(nextTarget.clone().add(offset))
    controls.update()
  }, [annotations, focusRequest])

  return (
    <section className="viewer-panel" aria-label="Point cloud viewer">
      <div
        ref={mountRef}
        className="viewer-canvas-container"
        data-point-count={pointCloudData?.pointCount ?? 0}
        data-annotation-count={annotationsVisible ? annotations.length : 0}
        data-selected-annotation-id={selectedAnnotationId ?? ''}
        data-keyboard-flight-mode={keyboardFlightMode ? 'on' : 'off'}
      />
    </section>
  )
}
