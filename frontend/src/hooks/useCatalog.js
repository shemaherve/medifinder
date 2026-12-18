import { useEffect, useState } from 'react'
import { reservationApi } from '../services/reservationApi'

export function useCatalog() {
  const [catalog, setCatalog] = useState({ items: [], pharmacies: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    reservationApi.catalog()
      .then((result) => { if (active) setCatalog(result) })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return { ...catalog, loading, error }
}
