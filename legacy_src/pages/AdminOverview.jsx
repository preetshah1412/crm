import React from 'react'
import { salesByMonth, weeklySales, products, orders, activities, leads } from '../data/mockData'
import LineChart from '../components/LineChart'

function KPI({ label, value, hint }){
  return (
    <div className="kpi-card panel">
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {hint && <div className="kpi-hint">{hint}</div>}
    </div>
  )
}

function ActivityList(){
  return (
    <div className="panel">
      <h4>Recent Activity</h4>
      <ul className="activity-list">
        {activities.slice(0,8).map(a=> (
          <li key={a.id}><strong>{a.title}</strong> · {a.date} · <span className="muted">{a.by}</span></li>
        ))}
      </ul>
    </div>
  )
}

function RecentOrders(){
  return (
    <div className="panel">
      <h4>Recent Orders</h4>
      <table style={{width:'100%'}}>
        <thead><tr><th>Order</th><th>Client</th><th>Material</th><th>Qty</th><th>Status</th></tr></thead>
        <tbody>
          {orders.map(o=>{
            const lead = leads.find(l=>l.id === o.leadId)
            const prod = products.find(p=>p.sku === o.material)
            return <tr key={o.id}><td>{o.id}</td><td>{lead?.name}</td><td>{prod?.name}</td><td>{o.qtyM2}</td><td>{o.status}</td></tr>
          })}
        </tbody>
      </table>
    </div>
  )
}

export default function AdminOverview(){
  const totalRevenue = orders.reduce((s,o)=>s + o.total,0)
  const openOrders = orders.filter(o=>o.status !== 'Shipped').length
  const topProduct = products.reduce((acc,p)=>{
    const sold = orders.filter(o=>o.material===p.sku).reduce((s,o)=>s+o.qtyM2,0)
    return sold > acc.sold ? { product:p, sold } : acc
  }, { product:null, sold: -1 })

  return (
    <div className="page admin-overview">
      <div className="page-header"><h2>Admin Overview</h2><div className="muted">Overview of recent sales, orders and activities</div></div>

      <div className="kpi-row" style={{display:'flex',gap:12,marginBottom:12}}>
        <KPI label="Total Revenue" value={`$${totalRevenue}`} hint={`${orders.length} orders`} />
        <KPI label="Open Orders" value={openOrders} hint="Needs attention" />
        <KPI label="Active Leads" value={leads.length} hint="In pipeline" />
        <KPI label="Top Product" value={topProduct.product?.name || '—'} hint={`${topProduct.sold>0?topProduct.sold+' m² sold':'0 sold'}`} />
      </div>

      <div style={{display:'grid',gridTemplateColumns:'2fr 1fr',gap:12}}>
        <div className="panel">
          <h4>Revenue (12 months)</h4>
          <div style={{height:260}}>
            <LineChart data={salesByMonth} />
          </div>
        </div>

        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          <ActivityList />
          <RecentOrders />
        </div>
      </div>

    </div>
  )
}
