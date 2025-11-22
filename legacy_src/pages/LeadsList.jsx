import React from 'react'
import { leads } from '../data/mockData'
import { Link } from 'react-router-dom'

export default function LeadsList(){
  return (
    <div className="page leads-list">
      <div className="page-header"><h2>Leads</h2></div>
      <div className="panel">
        <table style={{width:'100%'}}>
          <thead><tr><th>Lead</th><th>Company</th><th>Source</th><th>Project</th><th>Stage</th></tr></thead>
          <tbody>
            {leads.map(l=> (
              <tr key={l.id}>
                <td><Link to={`/lead/${l.id}`}>{l.name}</Link></td>
                <td>{l.company}</td>
                <td>{l.source}</td>
                <td>{l.project}</td>
                <td>{l.stage}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
