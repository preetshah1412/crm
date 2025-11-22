import React from 'react'
import { products } from '../data/mockData'
import RequestSampleModal from '../components/RequestSampleModal'

export default function MaterialExplorer(){
  const [modalOpen, setModalOpen] = React.useState(false)
  const [selected, setSelected] = React.useState(null)

  function openFor(product){ setSelected(product); setModalOpen(true) }

  return (
    <div className="page materials">
      <div className="page-header">
        <h2>Materials Catalog</h2>
      </div>

      <div className="materials-grid">
        {products.map(p=> (
          <div key={p.sku} className="material-card panel">
            <div className="material-thumb" style={{backgroundImage:`url(${p.images?.[0]})`}} />
            <div className="material-info">
              <div className="sku">{p.sku}</div>
              <div className="title">{p.name}</div>
              <div className="meta">{p.category} • {p.material} • {p.finish}</div>
              <div className="muted">{p.size} • {p.thickness} • {p.origin}</div>
              <div style={{marginTop:8, display:'flex', gap:8}}>
                <button className="btn" onClick={()=>openFor(p)}>Request Sample</button>
                <button className="btn ghost">Add to Quote</button>
              </div>
              <div style={{marginTop:8}} className="muted">Lead time: {p.leadTimeDays} days · ${p.pricePerM2}/m²</div>
            </div>
          </div>
        ))}
      </div>

      <RequestSampleModal open={modalOpen} onClose={() => setModalOpen(false)} initialProduct={selected} />
    </div>
  )
}
