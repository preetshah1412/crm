import React from 'react'
import { NavLink } from 'react-router-dom'

const items = [
  { to: '/', label: 'Dashboard', icon: '🏠' },
  { to: '/leads', label: 'Leads', icon: '👥' },
  { to: '/materials', label: 'Materials', icon: '🪨' },
  { to: '/quotes', label: 'Quotes', icon: '🧾' },
  { to: '/samples', label: 'Samples', icon: '📦' },
  { to: '/projects', label: 'Projects', icon: '📁' },
  { to: '/admin', label: 'Admin', icon: '📊' }
]

export default function Sidebar({ collapsed }) {
  return (
    <nav className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="logo" title="The Stone Casa" />
      <div style={{flex:1,width:'100%'}}>
        <div className="nav-list">
          {items.map(it => (
            <NavLink key={it.to} to={it.to} className={({isActive})=> 'nav-item' + (isActive ? ' active' : '')}>
              <div className="nav-icon" aria-hidden>{it.icon}</div>
              <div className="nav-label">{it.label}</div>
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  )
}
