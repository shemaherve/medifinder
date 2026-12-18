import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, ArrowRight, Clock3, Info, Search, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatRwf } from '../../utils/format'
import StatusBadge from '../../components/shared/StatusBadge'
import MedicineArtwork from '../../components/shared/MedicineArtwork'
import { finalReservationStatuses } from '../../constants/reservationStatuses'
import { reservationApi } from '../../services/reservationApi'

function formatDate(value) {
  return new Intl.DateTimeFormat('en-RW', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

export default function PatientReservationsPage({ history = false, notifications = false }) {
  const [reservations, setReservations] = useState([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState('')
  const [error, setError] = useState('')
  const title = notifications ? 'Notifications' : history ? 'Reservation history' : 'My reservations'

  const loadReservations = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const result = await reservationApi.mine()
      setReservations(result.items)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadReservations() }, [loadReservations])

  const mine = useMemo(() => reservations.filter((item) => !notifications && (history
    ? finalReservationStatuses.includes(item.status)
    : !finalReservationStatuses.includes(item.status))), [reservations, history, notifications])
  const shown = useMemo(() => mine.filter((item) => [item.reference, item.medicine.name, item.pharmacy.name].join(' ').toLowerCase().includes(query.toLowerCase())), [mine, query])

  const cancelReservation = async (item) => {
    setSavingId(item.id)
    setError('')
    try {
      const result = await reservationApi.cancel(item.id)
      setReservations((current) => current.map((row) => row.id === item.id ? result.item : row))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSavingId('')
    }
  }

  if (notifications) return <div className="dashboard-page"><div className="page-heading"><div><span className="eyebrow">Stay in the loop</span><h1>Notifications</h1><p>Updates about your medicine reservations.</p></div></div>{error && <div className="form-error" role="alert"><AlertCircle size={16} />{error}<button className="text-link" onClick={loadReservations}>Retry</button></div>}{loading ? <div className="empty-inline"><p>Loading notifications…</p></div> : reservations.length ? <div className="notification-list">{reservations.slice(0, 8).map((item) => <article key={item.id} className="notification-card"><span className={'notification-icon ' + (item.status === 'Ready for collection' ? 'notification-ready' : 'notification-update')}>{item.status === 'Ready for collection' ? <ShoppingBag size={18} /> : <Info size={18} />}</span><div><strong>{item.status === 'Ready for collection' ? 'Ready for collection' : 'Reservation ' + item.status.toLowerCase()}</strong><p>{item.medicine.name} at {item.pharmacy.name}. {item.status === 'Ready for collection' ? 'Your pharmacy is ready for you.' : 'Your reservation is currently ' + item.status.toLowerCase() + '.'}</p><small><Clock3 size={12} />{formatDate(item.createdAt)}</small></div><Link className="icon-button" to="/patient/reservations" aria-label="View reservation"><ArrowRight size={16} /></Link></article>)}</div> : <div className="empty-state table-empty"><span className="empty-state-icon"><Info /></span><h2>No updates yet</h2><p>Reservation status updates from pharmacies will appear here.</p><Link className="button button-primary" to="/medicines">Find medicine</Link></div>}</div>

  return <div className="dashboard-page"><div className="page-heading"><div><span className="eyebrow">{history ? 'Your past collection details' : 'Keep your medicine close'}</span><h1>{title}</h1><p>{history ? 'A record of the medicine you collected or cancelled.' : 'Track your upcoming pharmacy collections and requests.'}</p></div><Link className="button button-primary" to="/medicines"><Search size={16} /> Find medicine</Link></div>
    <div className="reservation-summary-strip"><span className="reservation-strip-icon"><ShoppingBag size={19} /></span><span><strong>{shown.length} {history ? 'past reservations' : 'active reservations'}</strong><small>{history ? 'Your completed and cancelled reservations' : 'Keep your reference number handy when collecting'}</small></span><span className="reservation-strip-note"><Info size={15} />Pay at the pharmacy when you collect.</span></div>
    {error && <div className="form-error" role="alert"><AlertCircle size={16} />{error}<button className="text-link" onClick={loadReservations}>Retry</button></div>}
    <section className="dashboard-panel reservation-table-panel"><div className="panel-heading table-panel-heading"><div><span className="eyebrow">{history ? 'Past reservations' : 'Your upcoming medicine'}</span><h2>{history ? 'Collection history' : 'Reservation details'}</h2></div><label className="table-search"><Search size={15} /><input placeholder="Search reservations" value={query} onChange={(event) => setQuery(event.target.value)} /></label></div>
      {loading ? <div className="empty-state table-empty"><p>Loading reservations…</p></div> : shown.length ? <div className="responsive-table-wrap"><table className="data-table reservation-table"><thead><tr><th>Medicine</th><th>Pharmacy</th><th>Reserved on</th><th>Quantity</th><th>Total</th><th>Status</th><th /></tr></thead><tbody>{shown.map((item) => <tr key={item.id}><td><div className="table-medicine"><MedicineArtwork type={item.medicine.image} small /><span><strong>{item.medicine.name}</strong><small>#{item.reference}</small></span></div></td><td><div className="table-pharmacy"><strong>{item.pharmacy.name}</strong><small>{item.pharmacy.area}</small></div></td><td>{formatDate(item.createdAt)}</td><td>{item.quantity} pack{item.quantity > 1 ? 's' : ''}</td><td><strong>{formatRwf(item.total)}</strong></td><td><StatusBadge status={item.status} /></td><td>{!history && item.status === 'Pending' && <button className="table-action-link cancel-action" disabled={savingId === item.id} onClick={() => cancelReservation(item)}>{savingId === item.id ? 'Cancelling…' : 'Cancel'}</button>}</td></tr>)}</tbody></table></div> : <div className="empty-state table-empty"><span className="empty-state-icon">{history ? <Clock3 /> : <ShoppingBag />}</span><h2>{query ? 'No matching reservations' : history ? 'No history yet' : 'No active reservations'}</h2><p>{query ? 'Try another reference number, medicine or pharmacy.' : 'When you reserve medicine, your collection details will appear here.'}</p>{!query && <Link className="button button-primary" to="/medicines">Find medicine <ArrowRight size={15} /></Link>}</div>}
    </section>
  </div>
}
