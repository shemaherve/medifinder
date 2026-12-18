import { useEffect, useState } from 'react'
import { ArrowRight, CalendarDays, ChevronRight, CirclePlus, Clock3, Heart, MapPin, PackageCheck, Search, ShieldCheck, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { formatRwf } from '../../utils/format'
import { reservationApi } from '../../services/reservationApi'
import { formatToday } from '../../utils/date'
import { useCatalog } from '../../hooks/useCatalog'
import StatusBadge from '../../components/shared/StatusBadge'
import PharmacyCard from '../../components/shared/PharmacyCard'
import MedicineArtwork from '../../components/shared/MedicineArtwork'

export default function PatientDashboardPage() {
  const { user } = useAuth()
  const { items: medicines, pharmacies, loading: catalogLoading, error: catalogError } = useCatalog()
  const [reservations, setReservations] = useState([])
  const [loadingReservations, setLoadingReservations] = useState(true)
  const [reservationError, setReservationError] = useState('')

  useEffect(() => {
    let active = true
    reservationApi.mine()
      .then((result) => { if (active) setReservations(result.items) })
      .catch((error) => { if (active) setReservationError(error.message) })
      .finally(() => { if (active) setLoadingReservations(false) })
    return () => { active = false }
  }, [])

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there'
  const activeReservations = reservations.filter((item) => !['Completed', 'Cancelled'].includes(item.status))
  const recent = reservations.slice(0, 3)
  const collected = reservations.filter((item) => item.status === 'Completed').length

  return <div className="dashboard-page">
    <div className="dashboard-welcome-row"><div><span className="eyebrow">{formatToday()}</span><h1>Good morning, {firstName}</h1><p>Search pharmacy listings and manage your medicine reservations.</p></div><Link className="button button-primary" to="/medicines"><Search size={17} /> Find medicine</Link></div>
    <div className="patient-welcome-banner"><div><span className="banner-eyebrow"><Heart size={14} /> Your care, in one place</span><h2>Medicine when you need it.<br /><span>Clearer choices, too.</span></h2><p>Compare pharmacy supplied prices and availability before you travel.</p><Link className="button button-white" to="/medicines">Browse medicine listings <ArrowRight size={16} /></Link></div><div className="patient-banner-visual"><span className="banner-ring" /><span className="banner-cross"><i /><i /></span><div className="banner-pill" /><div className="banner-caption"><ShieldCheck size={17} /><span><strong>Pharmacy listings</strong><small>Stock entered by partners</small></span></div></div></div>
    <div className="summary-grid patient-summary"><article className="summary-card"><span className="summary-icon summary-blue"><ShoppingBag size={19} /></span><span className="summary-meta">ACTIVE RESERVATIONS</span><strong>{loadingReservations ? '—' : activeReservations.length.toString().padStart(2, '0')}</strong><small>Awaiting collection or pharmacy response</small></article><article className="summary-card"><span className="summary-icon summary-green"><PackageCheck size={19} /></span><span className="summary-meta">COMPLETED RESERVATIONS</span><strong>{loadingReservations ? '—' : collected.toString().padStart(2, '0')}</strong><small>Recorded in your account</small></article><article className="summary-card"><span className="summary-icon summary-teal"><MapPin size={19} /></span><span className="summary-meta">PHARMACIES WITH LISTINGS</span><strong>{catalogLoading ? '—' : pharmacies.length.toString().padStart(2, '0')}</strong><small>Active medicine inventory</small></article></div>
    <div className="dashboard-two-column">
      <section className="dashboard-panel recent-reservations"><div className="panel-heading"><div><span className="eyebrow">Your latest activity</span><h2>Recent reservations</h2></div><Link className="text-link" to="/patient/reservations">View all <ArrowRight size={14} /></Link></div>
        {reservationError && <p className="form-error" role="alert">{reservationError}</p>}
        {loadingReservations ? <div className="empty-inline"><p>Loading reservations...</p></div> : recent.length ? <div className="recent-reservation-list">{recent.map((item) => <article className="recent-reservation" key={item.id}><MedicineArtwork type={item.medicine.image} small /><div className="recent-reservation-info"><strong>{item.medicine.name}</strong><span>{item.pharmacy.name}</span><small><CalendarDays size={12} />{new Intl.DateTimeFormat('en-RW', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.createdAt))}</small></div><div className="recent-reservation-end"><StatusBadge status={item.status} /><span>{formatRwf(item.total)}</span></div></article>)}</div> : <div className="empty-inline"><p>No reservations yet.</p><Link to="/medicines">Find medicine <ArrowRight size={14} /></Link></div>}
      </section>
      <section className="dashboard-panel quick-actions-panel"><div className="panel-heading"><div><span className="eyebrow">A quick start</span><h2>Quick actions</h2></div></div><div className="quick-action-list"><Link to="/medicines"><span className="quick-action-icon quick-blue"><Search size={17} /></span><span><strong>Search medicine listings</strong><small>Compare current pharmacy stock</small></span><ChevronRight size={16} /></Link><Link to="/patient/reservations"><span className="quick-action-icon quick-green"><ShoppingBag size={17} /></span><span><strong>Track a reservation</strong><small>Review its latest status</small></span><ChevronRight size={16} /></Link><Link to="/patient/profile"><span className="quick-action-icon quick-lilac"><CirclePlus size={17} /></span><span><strong>Update your profile</strong><small>Keep your contact details current</small></span><ChevronRight size={16} /></Link></div><div className="safe-collection-note"><Clock3 size={16} /><span>Check the pharmacy opening hours before collection.</span></div></section>
    </div>
    <section className="dashboard-panel nearby-panel"><div className="panel-heading"><div><span className="eyebrow">Pharmacy partners</span><h2>Pharmacies with available stock</h2></div><Link className="text-link" to="/pharmacies">Explore pharmacies <ArrowRight size={14} /></Link></div>{catalogError && <p className="form-error" role="alert">{catalogError}</p>}{catalogLoading ? <div className="empty-inline"><p>Loading pharmacy listings...</p></div> : pharmacies.length ? <div className="pharmacy-grid dashboard-pharmacy-grid">{pharmacies.slice(0, 3).map((pharmacy) => <PharmacyCard key={pharmacy.id} pharmacy={pharmacy} />)}</div> : <div className="empty-inline"><p>No pharmacy listings are available yet.</p></div>}</section>
    <section className="dashboard-panel suggested-panel"><div className="panel-heading"><div><span className="eyebrow">Medicine catalogue</span><h2>Available medicines</h2></div><Link className="text-link" to="/medicines">Browse all <ArrowRight size={14} /></Link></div>{catalogLoading ? <div className="empty-inline"><p>Loading medicine listings...</p></div> : medicines.length ? <div className="suggested-medicines">{medicines.slice(0, 3).map((medicine) => <Link to={`/medicines/${medicine.id}`} key={medicine.id} className="suggested-medicine"><MedicineArtwork type={medicine.image} small /><span><strong>{medicine.name}</strong><small>{medicine.category} · {formatRwf(Math.min(...medicine.offers.map((offer) => offer.price)))}</small></span><ChevronRight size={15} /></Link>)}</div> : <div className="empty-inline"><p>No medicine listings are available yet.</p></div>}</section>
  </div>
}
