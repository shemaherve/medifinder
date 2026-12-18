import { useCallback, useEffect, useState } from 'react'
import { Activity, AlertCircle, ArrowRight, Check, Clock3, PackageCheck, Plus, ShoppingBag, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import StatusBadge from '../../components/shared/StatusBadge'
import MedicineArtwork from '../../components/shared/MedicineArtwork'
import { formatRwf } from '../../utils/format'
import { formatToday } from '../../utils/date'
import { pharmacyApi } from '../../services/pharmacyApi'

const emptyOverview = {
  stats: { totalListings: 0, availableListings: 0, lowStockListings: 0, pendingReservations: 0, confirmedReservations: 0, readyReservations: 0, completedReservations: 0, totalReservations: 0 },
  recentReservations: [],
  inventorySnapshot: [],
  weeklyActivity: [],
}

export default function PharmacyDashboardPage() {
  const { user } = useAuth()
  const [overview, setOverview] = useState(emptyOverview)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const loadOverview = useCallback(async () => {
    setLoading(true)
    setError('')
    try { setOverview(await pharmacyApi.overview()) }
    catch (requestError) { setError(requestError.message) }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { loadOverview() }, [loadOverview])

  const stats = overview.stats
  const recent = overview.recentReservations
  const stock = overview.inventorySnapshot
  const activity = overview.weeklyActivity
  const maxActivity = Math.max(1, ...activity.map((day) => day.count))
  const firstName = user?.pharmacy?.name || user?.name || 'pharmacy'
  const verified = Boolean(user?.pharmacy?.verified)
  const tiles = [
    { label: 'Medicines listed', value: stats.totalListings, note: `${stats.availableListings} currently available`, icon: PackageCheck, tone: 'summary-blue' },
    { label: 'Pending reservations', value: stats.pendingReservations, note: 'Requests needing a response', icon: Clock3, tone: 'summary-orange' },
    { label: 'Completed collections', value: stats.completedReservations, note: 'Successfully collected', icon: PackageCheck, tone: 'summary-green' },
    { label: 'Total reservations', value: stats.totalReservations, note: 'Across your listed medicines', icon: Activity, tone: 'summary-teal' },
  ]

  return <div className="dashboard-page">
    <div className="dashboard-welcome-row"><div><span className="eyebrow">{formatToday()} · {user?.pharmacy?.district || user?.area || 'Rwanda'}</span><h1>Good morning, {firstName}</h1><p>Here is your pharmacy at a glance. Let’s keep care moving.</p></div><Link className="button button-primary" to="/pharmacy/inventory"><Plus size={17} /> Add medicine</Link></div>
    <div className="pharmacy-status-banner"><span className="pharmacy-status-check">{verified ? <Check size={16} /> : <Clock3 size={16} />}</span><span><strong>{verified ? 'Your pharmacy is verified and visible to patients.' : 'Your pharmacy account is awaiting verification.'}</strong><small>{verified ? 'Your pharmacy profile has been reviewed.' : 'You can manage stock while your profile is being reviewed.'}</small></span><Link to="/pharmacy/profile">View pharmacy profile <ArrowRight size={14} /></Link></div>
    {error && <div className="form-error" role="alert"><AlertCircle size={16} />{error}<button className="text-link" onClick={loadOverview}>Retry</button></div>}
    <div className="summary-grid pharmacy-summary">{tiles.map(({ label, value, note, icon: Icon, tone }) => <article className="summary-card" key={label}><span className={`summary-icon ${tone}`}><Icon size={19} /></span><span className="summary-meta">{label.toUpperCase()}</span><strong>{loading ? '—' : String(value).padStart(2, '0')}</strong><small>{note}</small></article>)}</div>
    <div className="dashboard-two-column pharmacy-dashboard-cols">
      <section className="dashboard-panel"><div className="panel-heading"><div><span className="eyebrow">Needs your attention</span><h2>Recent reservations</h2></div><Link className="text-link" to="/pharmacy/reservations">Manage all <ArrowRight size={14} /></Link></div>
        {loading ? <div className="empty-inline"><p>Loading reservations…</p></div> : recent.length ? <div className="recent-reservation-list">{recent.map((item) => <article className="recent-reservation pharmacy-recent" key={item.id}><span className="patient-avatar">{item.patient.name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2)}</span><div className="recent-reservation-info"><strong>{item.patient.name}</strong><span>{item.medicine.name}</span><small><Clock3 size={12} />{new Intl.DateTimeFormat('en-RW', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.createdAt))}</small></div><div className="recent-reservation-end"><StatusBadge status={item.status} /><span>{item.reference}</span></div></article>)}</div> : <div className="empty-inline"><p>No reservation requests yet.</p><Link to="/pharmacy/inventory">Review your inventory <ArrowRight size={14} /></Link></div>}
      </section>
      <section className="dashboard-panel inventory-snapshot"><div className="panel-heading"><div><span className="eyebrow">Stock watch</span><h2>Inventory snapshot</h2></div><Link className="text-link" to="/pharmacy/inventory">View inventory <ArrowRight size={14} /></Link></div>
        {loading ? <div className="empty-inline"><p>Loading inventory…</p></div> : stock.length ? <div className="inventory-snapshot-list">{stock.map((item) => <div className="inventory-snapshot-row" key={item.id}><span className="snapshot-medicine-icon"><MedicineArtwork type={item.medicine.image} small /></span><span><strong>{item.medicine.name}</strong><small>{item.quantity} packs remaining</small></span><span className={`stock-meter${item.quantity <= 10 ? ' meter-low' : ''}`}><i style={{ width: `${Math.max(4, Math.min(100, item.quantity * 2))}%` }} /></span>{item.quantity <= 10 && <span className="low-stock-tag">Low</span>}</div>)}</div> : <div className="empty-inline"><p>No medicine listings yet.</p><Link to="/pharmacy/inventory">Add your first medicine <ArrowRight size={14} /></Link></div>}
        <div className="inventory-performance"><span><TrendingUp size={16} />Available stock</span><strong>{stats.totalListings ? Math.round(stats.availableListings / stats.totalListings * 100) : 0}%</strong></div>
      </section>
    </div>
    <section className="dashboard-panel performance-panel"><div className="panel-heading"><div><span className="eyebrow">Reservation activity</span><h2>Last 7 days</h2></div><span className="chart-period">{stats.totalReservations} total reservations</span></div>
      {loading ? <div className="empty-inline"><p>Loading weekly activity…</p></div> : <div className="activity-chart"><div className="chart-y-labels"><span>{maxActivity}</span><span>{Math.round(maxActivity * .75)}</span><span>{Math.round(maxActivity * .5)}</span><span>{Math.round(maxActivity * .25)}</span><span>0</span></div><div className="chart-bars-area"><div className="chart-grid-lines"><i /><i /><i /><i /></div>{activity.map((day) => <div className="activity-bar-wrap" key={day.date} title={`${day.count} reservations`}><span className="activity-bar" style={{ height: `${Math.max(3, day.count / maxActivity * 84)}%` }} /><small>{day.label}</small></div>)}</div><div className="chart-summary"><span><span className="chart-legend-dot" />Reservation requests</span><strong>{stats.pendingReservations + stats.confirmedReservations + stats.readyReservations} active <span><ShoppingBag size={13} /></span></strong></div></div>}
    </section>
  </div>
}
