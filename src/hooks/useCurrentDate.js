import { useEffect, useState } from 'react'
import { localDate } from '../utils/dates.js'

export default function useCurrentDate() {
  const [today, setToday] = useState(localDate)
  useEffect(() => {
    let timer
    function refresh() {
      clearTimeout(timer)
      const now = new Date()
      setToday(localDate(now))
      timer = setTimeout(refresh, new Date(now).setHours(24, 0, 0, 0) - now.getTime() + 50)
    }
    refresh()
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return today
}
