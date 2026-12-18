import { createContext, useCallback, useContext, useRef, useState } from 'react'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [favorites, setFavorites] = useState([])
  const [toast, setToast] = useState('')
  const toastTimer = useRef(null)

  const announce = useCallback((message) => {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(''), 3200)
  }, [])

  const toggleFavorite = useCallback((medicineId) => {
    setFavorites((current) => current.includes(medicineId)
      ? current.filter((id) => id !== medicineId)
      : [...current, medicineId])
  }, [])

  return <AppContext.Provider value={{ favorites, toast, announce, toggleFavorite }}>{children}</AppContext.Provider>
}

export const useApp = () => {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used inside AppProvider.')
  return context
}
