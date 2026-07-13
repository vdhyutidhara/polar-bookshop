import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { useSync } from './hooks/useSync'
import Search from './pages/Search'
import MyShelf from './pages/MyShelf'

export default function App() {
  const { isOnline, pendingCount } = useSync()

  return (
    <BrowserRouter>
      {!isOnline && (
        <div role="status" aria-live="polite" className="offline-banner">
          Offline{pendingCount > 0 ? ` — ${pendingCount} change${pendingCount === 1 ? '' : 's'} pending sync` : ' — changes saved locally'}
        </div>
      )}
      <nav className="app-nav">
        <span className="app-title">Shelf</span>
        <NavLink to="/" end>Search</NavLink>
        <NavLink to="/shelf">My Shelf</NavLink>
      </nav>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Search />} />
          <Route path="/shelf" element={<MyShelf />} />
        </Routes>
      </main>
    </BrowserRouter>
  )
}
