import { Cross } from 'lucide-react'

export default function BrandMark({ inverse = false, compact = false }) {
  return <span className={`brand-mark${inverse ? ' brand-mark-inverse' : ''}`}>
    <span className="brand-symbol"><Cross size={18} strokeWidth={3} /></span>
    {!compact && <span>Med<span className="brand-finder">Finder</span></span>}
  </span>
}
