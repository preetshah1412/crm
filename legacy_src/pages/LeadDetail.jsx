import React from 'react'
import useMockData from '../hooks/useMockData'
import RequestSampleModal from '../components/RequestSampleModal'
import { leads } from '../data/mockData'
import { useParams } from 'react-router-dom'

export default function LeadDetail(){
  const { id } = useParams()
  const { loading } = useMockData(200)
  const [modalOpen, setModalOpen] = React.useState(false)

  const lead = leads.find(l => l.id === id) || leads[0]

  return (
    <div className="page lead-detail">
      <div className="page-header">
        <h2>{lead.name} — {lead.company}</h2>
        <div className="lead-meta">{lead.stage} · Project: {lead.project}</div>
      </div>

      <div className="lead-grid">
        <section className="lead-overview panel">
          <h3>Contact</h3>
          <p><strong>Email:</strong> {lead.email}</p>
          <p><strong>Phone:</strong> {lead.phone}</p>

          <div style={{marginTop:12}}>
            <button className="btn primary" onClick={() => setModalOpen(true)}>Request Sample</button>
            <button className="btn">Schedule Measure</button>
            <button className="btn ghost">Create Quote</button>
          </div>
        </section>

        <section className="lead-activity panel">
          <h3>Activities & Timeline</h3>
          {loading ? <div className="muted">Loading recent activity…</div> : (
            <ul>
              <li>Sample requested: Nero Marquina (sent)</li>
              <li>Call: Discuss color & finish — 02 Nov 2025</li>
              <li>Visit: Showroom visit scheduled — 15 Nov 2025</li>
            </ul>
          )}
        </section>

        <section className="lead-right panel">
          <h3>Samples</h3>
          <div className="sample-list">
            <div className="sample-item">
              <div className="thumb"/> <div>Nero Marquina - Tile - Sent</div>
            </div>
            <div className="sample-item">
              <div className="thumb"/> <div>Calacatta Gold - Slab - Requested</div>
            </div>
          </div>
        </section>
      </div>

      <RequestSampleModal open={modalOpen} onClose={() => setModalOpen(false)} initialProduct={null} />
    </div>
  )
}
