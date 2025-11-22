import { useEffect, useState } from 'react'
import { salesByMonth, weeklySales } from '../data/mockData'

// Simple hook that simulates fetching mock data (returns a promise-like delay)
export default function useMockData(delay = 400) {
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState({ salesByMonth: null, weeklySales: null })

  useEffect(() => {
    let mounted = true
    const t = setTimeout(() => {
      if (!mounted) return
      setData({ salesByMonth, weeklySales })
      setLoading(false)
    }, delay)

    return () => {
      mounted = false
      clearTimeout(t)
    }
  }, [delay])

  return { loading, data }
}
