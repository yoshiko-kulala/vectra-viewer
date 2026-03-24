import { Toolbar } from '../components/Toolbar'
import { ViewerPlaceholder } from '../components/ViewerPlaceholder'
import { Sidebar } from '../components/Sidebar'

export function AppShell() {
  return (
    <div className="app-shell">
      <Toolbar />
      <main className="content-layout">
        <ViewerPlaceholder />
        <Sidebar />
      </main>
    </div>
  )
}
