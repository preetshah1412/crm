import React from 'react'

export default function Samples(){
  const requests = JSON.parse(localStorage.getItem('sampleRequests') || '[]')

  return (
    <div className="page samples">
      <div className="page-header"><h2>Samples Center</h2></div>
      <div className="panel">
        {requests.length === 0 ? (
          <p>No sample requests yet. Use Material Explorer or a Lead to request samples.</p>
        ) : (
          <table style={{width:'100%'}}>
            <thead><tr><th>ID</th><th>Material</th><th>Qty</th><th>Address</th><th>Requested</th></tr></thead>
            <tbody>
              {requests.map(r=> (
                <tr key={r.id}><td>{r.id}</td><td>{r.productSku}</td><td>{r.qty}</td><td>{r.address}</td><td>{new Date(r.createdAt).toLocaleString()}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
