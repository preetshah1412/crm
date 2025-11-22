import React, {useState} from 'react'
import { products } from '../data/mockData'

function saveSampleRequest(payload){
  const existing = JSON.parse(localStorage.getItem('sampleRequests') || '[]')
  existing.unshift({...payload, id: 'SR-' + Date.now()})
  localStorage.setItem('sampleRequests', JSON.stringify(existing))
}

export default function RequestSampleModal({ open, onClose, initialProduct }){
  const [productSku, setProductSku] = useState(initialProduct?.sku || '')
  const [qty, setQty] = useState(1)
  const [address, setAddress] = useState('')
  const [notes, setNotes] = useState('')

  if (!open) return null

  const prod = products.find(p=>p.sku === productSku) || initialProduct

  function submit(e){
    e.preventDefault()
    saveSampleRequest({ productSku, qty, address, notes, createdAt: new Date().toISOString() })
    onClose && onClose()
  }

  return (
    <div className="modal-backdrop">
      <div className="modal panel">
        <h3>Request Sample</h3>
        <form onSubmit={submit}>
          <label>Material</label>
          <select value={productSku} onChange={e=>setProductSku(e.target.value)} required>
            <option value="">Select material</option>
            {products.map(p=> <option key={p.sku} value={p.sku}>{p.name} — {p.sku}</option>)}
          </select>

          <label>Quantity</label>
          <input type="number" min={1} value={qty} onChange={e=>setQty(e.target.value)} />

          <label>Ship to address</label>
          <input value={address} onChange={e=>setAddress(e.target.value)} placeholder="Client or site address" />

          <label>Notes</label>
          <textarea value={notes} onChange={e=>setNotes(e.target.value)} />

          <div style={{marginTop:12,display:'flex',gap:8}}>
            <button className="btn primary" type="submit">Send Request</button>
            <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  )
}
