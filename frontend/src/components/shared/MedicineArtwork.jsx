import { Pill, CirclePlus, HeartPulse, FlaskConical } from 'lucide-react'

const artwork = {
  tablet: { icon: Pill, className: 'artwork-blue' },
  capsule: { icon: Pill, className: 'artwork-lilac' },
  vitamin: { icon: CirclePlus, className: 'artwork-green' },
  sachet: { icon: HeartPulse, className: 'artwork-peach' },
}

export default function MedicineArtwork({ type = 'tablet', small = false }) {
  const { icon: Icon, className } = artwork[type] || artwork.tablet
  return <div className={`medicine-artwork ${className}${small ? ' artwork-small' : ''}`} aria-hidden="true"><span className="artwork-halo" /><Icon size={small ? 24 : 36} strokeWidth={1.5} /><span className="artwork-shape" /></div>
}
