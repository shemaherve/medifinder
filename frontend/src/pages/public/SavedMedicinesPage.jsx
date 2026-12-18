import { ArrowRight, Heart, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import MedicineCard from '../../components/shared/MedicineCard'
import { useCatalog } from '../../hooks/useCatalog'

export default function SavedMedicinesPage() {
  const { favorites } = useApp()
  const { items: medicines, loading, error } = useCatalog()
  const saved = medicines.filter((medicine) => favorites.includes(medicine.id))
  return <section className="saved-page"><div className="shell">
    <div className="breadcrumbs public-breadcrumbs"><Link to="/">Home</Link><span>/</span><strong>Saved medicines</strong></div>
    <div className="saved-page-heading"><span className="saved-heading-icon"><Heart size={18} /></span><div><span className="eyebrow">Keep what matters close</span><h1>Saved medicines</h1><p>Your shortlist of medicines to come back to.</p></div></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {loading ? <div className="empty-state saved-empty"><p>Loading medicine listings...</p></div> : saved.length ? <div className="medicine-card-grid saved-medicine-grid">{saved.map((medicine) => <MedicineCard key={medicine.id} medicine={medicine} />)}</div> : <div className="empty-state saved-empty"><span className="empty-state-icon"><Heart /></span><h2>No saved medicines yet</h2><p>Save a medicine from the live catalogue to see it here.</p><Link className="button button-primary" to="/medicines"><Search size={15} /> Find medicines <ArrowRight size={15} /></Link></div>}
  </div></section>
}
