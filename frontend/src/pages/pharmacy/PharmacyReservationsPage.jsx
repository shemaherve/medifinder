import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, ArrowRight, Check, ChevronDown, Clock3, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { formatRwf } from '../../utils/format'
import StatusBadge from '../../components/shared/StatusBadge'
import MedicineArtwork from '../../components/shared/MedicineArtwork'
import { finalReservationStatuses, reservationStatuses } from '../../constants/reservationStatuses'
import { pharmacyApi } from '../../services/pharmacyApi'

const allowedNext = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Ready for collection', 'Cancelled'],
  'Ready for collection': ['Completed', 'Cancelled'],
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en-RW', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

export default function PharmacyReservationsPage({ history = false }) {
  const { announce } = useApp()
  const [items, setItems] = useState([])
  const [stats, setStats] = useState(null)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('All statuses')
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState('')
  const [error, setError] = useState('')

  const loadReservations = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [reservationResult, overview] = await Promise.all([
        pharmacyApi.reservations(history),
        pharmacyApi.overview(),
      ])
      setItems(reservationResult.items)
      setStats(overview.stats)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [history])

  useEffect(() => { loadReservations() }, [loadReservations])

  const rows = useMemo(() => items.filter((item) =>
    (status === 'All statuses' || status === item.status)
    && `${item.patient.name} ${item.patient.phone ?? ''} ${item.reference} ${item.medicine.name}`.toLowerCase().includes(query.toLowerCase()),
  ), [items, status, query])

  const updateStatus = async (item, nextStatus) => {
    setUpdatingId(item.id)
    setError('')
    try {
      const result = await pharmacyApi.updateReservation(item.id, nextStatus)
      setItems((current) => finalReservationStatuses.includes(result.item.status) && !history
        ? current.filter((row) => row.id !== item.id)
        : current.map((row) => row.id === item.id ? result.item : row))
      const statKey = {
        Pending: 'pendingReservations',
        Confirmed: 'confirmedReservations',
        'Ready for collection': 'readyReservations',
        Completed: 'completedReservations',
      }
      setStats((current) => {
        if (!current) return current
        const previousKey = statKey[item.status]
        const nextKey = statKey[nextStatus]
        return {
          ...current,
          ...(previousKey ? { [previousKey]: Math.max(0, current[previousKey] - 1) } : {}),
          ...(nextKey ? { [nextKey]: current[nextKey] + 1 } : {}),
        }
      })
      announce(`Reservation marked ${nextStatus.toLowerCase()}.`)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setUpdatingId('')
    }
  }

  return <div className="dashboard-page">
    <div className="page-heading"><div><span className="eyebrow">Patient requests</span><h1>{history ? 'Reservation history' : 'Manage reservations'}</h1><p>{history ? 'Completed collections and past requests.' : 'Review patient requests and keep their reservation status current.'}</p></div></div>
    <div className="inventory-stats reservation-stats"><div><span>Awaiting response</span><strong>{stats?.pendingReservations ?? '—'}</strong></div><div><span>Confirmed</span><strong>{stats?.confirmedReservations ?? '—'}</strong></div><div><span>Ready for collection</span><strong>{stats?.readyReservations ?? '—'}</strong></div><div><span>Completed</span><strong>{stats?.completedReservations ?? '—'}</strong></div></div>
    {error && <div className="form-error" role="alert"><AlertCircle size={16} />{error}<button className="text-link" onClick={loadReservations}>Retry</button></div>}
    <section className="dashboard-panel reservation-table-panel"><div className="panel-heading table-panel-heading"><div><span className="eyebrow">{history ? 'Past activity' : 'Recent activity'}</span><h2>{history ? 'Reservation history' : 'Reservation requests'}</h2></div><div className="inventory-table-tools"><label className="table-search"><Search size={15} /><input placeholder="Search patient, reference or medicine" value={query} onChange={(event) => setQuery(event.target.value)} /></label><label className="select-with-icon"><span className="sr-only">Filter reservation status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option>All statuses</option>{reservationStatuses.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={14} /></label></div></div>
      {loading ? <div className="empty-state table-empty"><p>Loading reservations…</p></div> : rows.length ? <div className="responsive-table-wrap"><table className="data-table reservation-table pharmacy-reservations-table"><thead><tr><th>Patient</th><th>Medicine</th><th>Request</th><th>Quantity</th><th>Estimated total</th><th>Status</th><th>Update</th></tr></thead><tbody>{rows.map((item) => <tr key={item.id}><td><div className="patient-table-cell"><span className="patient-avatar">{item.patient.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2)}</span><span><strong>{item.patient.name}</strong><small>{item.reference}{item.patient.phone ? ` · ${item.patient.phone}` : ''}</small></span></div></td><td><div className="table-medicine"><MedicineArtwork type={item.medicine.image} small /><span><strong>{item.medicine.name}</strong><small>{item.medicine.form}</small></span></div></td><td>{formatDate(item.createdAt)}</td><td>{item.quantity} pack{item.quantity > 1 ? 's' : ''}</td><td><strong>{formatRwf(item.total)}</strong></td><td><StatusBadge status={item.status} /></td><td>{!history && allowedNext[item.status]?.length ? <label className="status-select"><span className="sr-only">Update {item.reference}</span><select value={item.status} disabled={updatingId === item.id} onChange={(event) => updateStatus(item, event.target.value)}><option value={item.status}>{item.status}</option>{allowedNext[item.status].map((next) => <option key={next} value={next}>{next}</option>)}</select><ChevronDown size={13} /></label> : <span className="table-category">{history ? 'Closed' : 'No further actions'}</span>}</td></tr>)}</tbody></table></div> : <div className="empty-state table-empty"><span className="empty-state-icon">{history ? <Check /> : <Clock3 />}</span><h2>{query || status !== 'All statuses' ? 'No matching reservations' : history ? 'No reservation history yet' : 'No active requests yet'}</h2><p>{query || status !== 'All statuses' ? 'Try changing the search or status filter.' : history ? 'Completed and cancelled requests will appear here.' : 'Patient reservations for your medicine will appear here.'}</p><Link className="button button-secondary" to="/pharmacy">Back to overview <ArrowRight size={14} /></Link></div>}
    </section>
  </div>
}
