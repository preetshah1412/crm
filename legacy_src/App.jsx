import React from 'react'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import Dashboard from './components/Dashboard'
// Sidebar removed per request
import LeadDetail from './pages/LeadDetail'
import LeadsList from './pages/LeadsList'
import MaterialExplorer from './pages/MaterialExplorer'
import AdminOverview from './pages/AdminOverview'
import QuoteEditor from './pages/QuoteEditor'
import Samples from './pages/Samples'
import Projects from './pages/Projects'
import './index.css'

export default function App() {
  return (
    <BrowserRouter>
      <div className={`app-root`}>
        <div className="main-shell">
          <header className="app-header">
            <div style={{display:'flex',alignItems:'center',gap:12}}>
              <div className="app-logo" aria-hidden>
                <div className="logo-mark" />
              </div>
              <div className="brand-header">The Stone Casa CRM</div>
            </div>
            <nav className="top-nav">
              <Link to="/">Dashboard</Link>
              <Link to="/leads">Leads</Link>
              <Link to="/materials">Materials</Link>
              <Link to="/quotes">Quotes</Link>
              <Link to="/samples">Samples</Link>
              <Link to="/admin">Admin</Link>
            </nav>
          </header>

          <div className="app-content">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/leads" element={<LeadsList />} />
              <Route path="/lead/:id" element={<LeadDetail />} />
              <Route path="/materials" element={<MaterialExplorer />} />
              <Route path="/admin" element={<AdminOverview />} />
              <Route path="/quotes" element={<QuoteEditor />} />
              <Route path="/samples" element={<Samples />} />
              <Route path="/projects" element={<Projects />} />
            </Routes>
          </div>
        </div>
      </div>
    </BrowserRouter>
  )
}
