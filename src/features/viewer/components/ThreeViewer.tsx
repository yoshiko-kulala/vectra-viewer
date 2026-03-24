import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

type ThreeViewerProps = {
  onResetViewReady: (resetView: (() => void) | null) => void
}

const DEFAULT_CAMERA_POSITION = new THREE.Vector3(4, 4, 4)

export function ThreeViewer({ onResetViewReady }: ThreeViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const mountNode = mountRef.current
    if (!mountNode) {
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

    return () => {
      onResetViewReady(null)
      resizeObserver.disconnect()
      renderer.setAnimationLoop(null)
      controls.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === mountNode) {
        mountNode.removeChild(renderer.domElement)
      }
      scene.clear()
    }
  }, [onResetViewReady])

  return (
    <section className="viewer-panel" aria-label="Point cloud viewer">
      <div ref={mountRef} className="viewer-canvas-container" />
    </section>
  )
}
