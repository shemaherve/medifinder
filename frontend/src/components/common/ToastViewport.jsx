import { CheckCircle2 } from 'lucide-react'
import { useApp } from '../../context/AppContext'

export default function ToastViewport() {
  const { toast } = useApp()
  return toast ? <div className="toast-viewport" role="status"><CheckCircle2 size={18} />{toast}</div> : null
}
