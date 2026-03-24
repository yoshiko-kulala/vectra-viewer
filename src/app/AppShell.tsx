import { useCallback, useState } from 'react'
import { Toolbar } from '../components/Toolbar'
import { Sidebar } from '../components/Sidebar'
import { ThreeViewer } from '../features/viewer/components/ThreeViewer'

export function AppShell() {
  const [resetView, setResetView] = useState<(() => void) | null>(null)

  const handleResetViewReady = useCallback((nextResetView: (() => void) | null) => {
    if (nextResetView === null) {
      setResetView(null)
      return
    }

    setResetView(() => nextResetView)
  }, [])

  return (
    <div className="app-shell">
      <Toolbar onResetView={resetView} />
      <main className="content-layout">
        <ThreeViewer onResetViewReady={handleResetViewReady} />
        <Sidebar />
      </main>
    </div>
  )
}
