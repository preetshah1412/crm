import React from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler
} from 'chart.js'
import { Line } from 'react-chartjs-2'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler)

export default function LineChart({ data }) {
  const options = {
    responsive: true,
    plugins: {
      legend: { labels: { color: '#cfcfcf' } },
      tooltip: { mode: 'index', intersect: false }
    },
    scales: {
      x: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#9aa0a6' } },
      y: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#9aa0a6' } }
    }
  }

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <Line options={options} data={data} />
    </div>
  )
}
