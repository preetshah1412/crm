import React from 'react'
import useMockData from '../hooks/useMockData'
import LineChart from './LineChart'
import BarChart from './BarChart'

export default function Dashboard() {
  return (
    <div className="dashboard-page">
      <main className="dashboard-main">
        <header className="topbar">
          <div className="search">
            <input placeholder="Search here..." />
          </div>
          <div className="profile">
            <div className="name">Uroos Fatima</div>
            <div className="avatar">UF</div>
          </div>
        </header>

        <section className="hero">
          <h2>Hello, Uroos</h2>
          <div className="stats-cards">
            <div className="card card-green">
              <div className="card-title">Weekly Balance</div>
              <div className="card-value">$20k</div>
              <div className="card-link">View entire list</div>
            </div>
            <div className="card card-yellow">
              <div className="card-title">Orders In Line</div>
              <div className="card-value">750</div>
              <div className="card-link">View entire list</div>
            </div>
            <div className="card card-pink">
              <div className="card-title">New Clients</div>
              <div className="card-value">150</div>
              <div className="card-link">View entire list</div>
            </div>
          </div>
        </section>

        <section className="content-grid">
          <div className="panel sales-panel">
            <div className="panel-header">Sales</div>
            <div style={{marginTop:8}}>
              {/* Sales line chart */}
              {/** show loading placeholder while mock data loads */}
              <ChartArea />
            </div>

            <div className="small-cards">
              <div className="small-card">
                <div style={{fontWeight:600, marginBottom:8}}>Weekly Sales</div>
                <div style={{height:120}}>
                  <WeeklyArea />
                </div>
              </div>
              <div className="small-card">Customer Details</div>
            </div>
          </div>

          <aside className="right-panel">
            <div className="panel mini-stats">
              <div className="panel-header">Calendar</div>
              <div className="calendar">(calendar placeholder)</div>
            </div>

            <div className="panel distribution">
              <div className="panel-header">Distributions</div>
              <div className="pie-placeholder">(pie chart)</div>
            </div>
          </aside>
        </section>
      </main>
    </div>
  )
}

function ChartArea(){
  const { loading, data } = useMockData()
  if (loading) return <div className="chart-placeholder">Loading chart…</div>
  return <div style={{height:260}}><LineChart data={data.salesByMonth} /></div>
}

function WeeklyArea(){
  const { loading, data } = useMockData()
  if (loading) return <div style={{height:120,display:'flex',alignItems:'center',justifyContent:'center',color:'#9aa0a6'}}>Loading…</div>
  return <BarChart data={data.weeklySales} />
}
