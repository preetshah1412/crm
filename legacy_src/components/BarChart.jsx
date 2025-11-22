import React from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend
} from 'chart.js'
import { Bar } from 'react-chartjs-2'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend)

export default function BarChart({ data }) {
  const options = {
    indexAxis: 'x',
    responsive: true,
    plugins: { legend: { display: false }, tooltip: { enabled: true } },
    scales: { x: { ticks: { color: '#9aa0a6' } }, y: { ticks: { color: '#9aa0a6' } } }
  }

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <Bar options={options} data={data} />
    </div>
  )
}
