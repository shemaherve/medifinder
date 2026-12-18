import { ArrowRight, Heart, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatRwf } from '../../utils/format'
import { useApp } from '../../context/AppContext'
import MedicineArtwork from './MedicineArtwork'

export default function MedicineCard({ medicine, featured = false }) {
  const { announce, favorites, toggleFavorite } = useApp()
  const isFavorite = favorites.includes(medicine.id)
  if (!medicine.offers?.length) return null
  const lowest = Math.min(...medicine.offers.map((offer) => offer.price))
  const inStock = medicine.offers.reduce((total, offer) => total + offer.quantity, 0)
  const bestOffer = medicine.offers.reduce((best, offer) => offer.price < best.price ? offer : best, medicine.offers[0])
  const pharmacy = bestOffer.pharmacy
  return <article className={`medicine-card${featured ? ' featured-medicine-card' : ''}`}>
    <div className="medicine-card-visual"><MedicineArtwork type={medicine.image} /><button className={`save-medicine${isFavorite ? ' is-saved' : ''}`} aria-label={isFavorite ? `Remove ${medicine.name} from saved medicines` : `Save ${medicine.name}`} aria-pressed={isFavorite} onClick={() => { toggleFavorite(medicine.id); announce(isFavorite ? 'Removed from saved medicines' : 'Added to saved medicines') }}><Heart size={16} fill={isFavorite ? 'currentColor' : 'none'} /></button></div>
    <div className="medicine-card-body"><span className="medicine-category">{medicine.category}</span><h3>{medicine.name}</h3><p className="medicine-form">{medicine.form}</p><div className="medicine-card-price"><strong>{formatRwf(lowest)}</strong><span>Lowest listed price</span><span className="available-dot"><i />{inStock} packs available</span></div>{pharmacy && <div className="medicine-card-pharmacy"><MapPin size={14} /><span>{pharmacy.name}</span>{pharmacy.distance != null && <small>{pharmacy.distance} km</small>}</div>}<div className="medicine-card-actions"><Link className="button button-primary button-small" to={`/medicines?q=${encodeURIComponent(medicine.name)}`}>Check availability</Link><Link className="text-link" to={`/medicines?q=${encodeURIComponent(medicine.name)}`}>Compare prices <ArrowRight size={14} /></Link></div></div>
  </article>
}
