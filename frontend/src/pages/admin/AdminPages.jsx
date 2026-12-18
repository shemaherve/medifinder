import { useCallback, useEffect, useState } from 'react'
import { Activity, ArrowDownToLine, Building2, Check, ChevronDown, ClipboardList, Database, Pencil, Pill, Plus, Search, ShieldCheck, Trash2, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { adminApi } from '../../services/adminApi'
import { formatRwf } from '../../utils/format'
import StatusBadge from '../../components/shared/StatusBadge'
import MedicineArtwork from '../../components/shared/MedicineArtwork'
import CrudModal from '../../components/shared/CrudModal'
import PasswordChangeForm from '../../components/shared/PasswordChangeForm'
import { reservationStatuses } from '../../constants/reservationStatuses'

const sectionInfo = {
  overview: { title: 'Platform overview', eyebrow: 'Administration', description: 'Live account, inventory, and reservation activity.' },
  patients: { title: 'Patients', eyebrow: 'Community', description: 'Review and manage patient accounts.' },
  pharmacies: { title: 'Pharmacies', eyebrow: 'Care network', description: 'Review and verify pharmacy partners.' },
  medicines: { title: 'Medicine catalogue', eyebrow: 'Catalogue', description: 'Manage medicine descriptions and catalogue records.' },
  reservations: { title: 'Reservations', eyebrow: 'Platform activity', description: 'Review reservation requests across the platform.' },
  reports: { title: 'Reports and analytics', eyebrow: 'Platform insights', description: 'Aggregated reservation activity from the database.' },
  settings: { title: 'Admin settings', eyebrow: 'Account security', description: 'Manage your administrator password.' },
}

const medicineFields = [
  { name: 'name', label: 'Medicine name' },
  { name: 'generic', label: 'Generic name', required: false },
  { name: 'category', label: 'Category', type: 'select', options: ['Pain relief', 'Antibiotics', 'Vitamins', 'Allergy', 'First aid', 'Cold & flu', 'Other'] },
  { name: 'form', label: 'Pack size or form' },
  { name: 'description', label: 'Description', type: 'textarea', required: false },
  { name: 'image', label: 'Artwork style', type: 'select', options: ['tablet', 'capsule', 'vitamin', 'sachet'], required: false },
]

const nextReservationStatuses = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Ready for collection', 'Cancelled'],
  'Ready for collection': ['Completed', 'Cancelled'],
}

function StatCard({ label, value, icon: Icon }) {
  return <article className="summary-card"><span className="summary-icon summary-blue"><Icon size={18} /></span><span className="summary-meta">{label}</span><strong>{value}</strong></article>
}

export default function AdminPages({ section }) {
  const page = sectionInfo[section] ?? sectionInfo.overview
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(section !== 'settings')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [medicineDialog, setMedicineDialog] = useState(null)

  const loadData = useCallback(async () => {
    if (section === 'settings') return
    setLoading(true)
    setError('')
    try {
      const params = { q: search, page: 1, limit: 100 }
      const result = section === 'overview' ? await adminApi.overview()
        : section === 'reports' ? await adminApi.reports(30)
          : section === 'patients' ? await adminApi.patients(params)
            : section === 'pharmacies' ? await adminApi.pharmacies(params)
              : section === 'medicines' ? await adminApi.medicines(params)
                : await adminApi.reservations({ ...params, status })
      setData(result)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [section, search, status])

  useEffect(() => { loadData() }, [loadData])

  const updatePatient = async (item) => {
    try { await adminApi.updatePatientStatus(item.id, !item.isActive); await loadData() }
    catch (requestError) { setError(requestError.message) }
  }

  const updatePharmacy = async (item) => {
    try { await adminApi.updatePharmacyVerification(item.id, !item.isVerified); await loadData() }
    catch (requestError) { setError(requestError.message) }
  }

  const updateReservation = async (item, nextStatus) => {
    try { await adminApi.updateReservationStatus(item.id, nextStatus); await loadData() }
    catch (requestError) { setError(requestError.message) }
  }

  const saveMedicine = async (values) => {
    setSaving(true)
    setError('')
    const payload = { ...values, generic: values.generic || '', description: values.description || '' }
    try {
      if (medicineDialog?.item) await adminApi.updateMedicine(medicineDialog.item.id, payload)
      else await adminApi.createMedicine(payload)
      setMedicineDialog(null)
      await loadData()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  const deleteMedicine = async (item) => {
    if (!window.confirm(`Delete ${item.name}? Medicines linked to inventory cannot be deleted.`)) return
    try { await adminApi.deleteMedicine(item.id); await loadData() }
    catch (requestError) { setError(requestError.message) }
  }

  const renderRows = () => {
    if (section === 'patients') return data.items.map((item) => <tr key={item.id}><td><strong>{item.name}</strong><small className="admin-table-subline">{item.email} · {item.phone || 'Phone not provided'}</small></td><td>{item.area || 'Area not provided'}</td><td>{item.reservationCount}</td><td><StatusBadge status={item.isActive ? 'Active' : 'Inactive'} /></td><td><button className="table-action-link" onClick={() => updatePatient(item)}>{item.isActive ? 'Deactivate' : 'Reactivate'}</button></td></tr>)
    if (section === 'pharmacies') return data.items.map((item) => <tr key={item.id}><td><strong>{item.businessName}</strong><small className="admin-table-subline">{item.owner.name} · {item.owner.email}</small></td><td>{item.address}, {item.district}</td><td>{item.listingCount}</td><td>{item.availableQuantity}</td><td><StatusBadge status={item.isVerified ? 'Verified' : 'Review needed'} /></td><td><button className="table-action-link" onClick={() => updatePharmacy(item)}>{item.isVerified ? 'Revoke verification' : <><Check size={13} /> Verify</>}</button></td></tr>)
    if (section === 'medicines') return data.items.map((item) => <tr key={item.id}><td><div className="table-medicine"><MedicineArtwork type={item.image} small /><span><strong>{item.name}</strong><small>{item.form}</small></span></div></td><td>{item.category}</td><td>{item.listingCount}</td><td>{item.totalQuantity}</td><td>{item.lowestPrice == null ? '—' : formatRwf(item.lowestPrice)}</td><td><div className="crud-row-actions"><button className="table-action-link" onClick={() => setMedicineDialog({ item })}><Pencil size={14} /> Edit</button><button className="table-action-delete" onClick={() => deleteMedicine(item)} aria-label={`Delete ${item.name}`}><Trash2 size={14} /></button></div></td></tr>)
    return data.items.map((item) => <tr key={item.id}><td><strong>{item.reference}</strong><small className="admin-table-subline">{new Intl.DateTimeFormat('en-RW', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.createdAt))}</small></td><td>{item.patient.name}</td><td>{item.medicine.name}</td><td>{item.pharmacy.name}</td><td>{item.quantity}</td><td><StatusBadge status={item.status} /></td><td>{nextReservationStatuses[item.status]?.length ? <label className="status-select"><span className="sr-only">Update {item.reference}</span><select value={item.status} onChange={(event) => updateReservation(item, event.target.value)}><option value={item.status}>{item.status}</option>{nextReservationStatuses[item.status].map((next) => <option key={next}>{next}</option>)}</select><ChevronDown size={13} /></label> : <span className="table-category">Closed</span>}</td></tr>)
  }

  return <div className="dashboard-page">
    <div className="page-heading"><div><span className="eyebrow">{page.eyebrow}</span><h1>{page.title}</h1><p>{page.description}</p></div>{section === 'medicines' && <button className="button button-primary" onClick={() => setMedicineDialog({})}><Plus size={16} /> Add medicine</button>}</div>
    {section === 'settings' ? <PasswordChangeForm /> : <>
      {error && <p className="form-error" role="alert">{error}<button className="text-link" onClick={loadData}>Retry</button></p>}
      {section === 'overview' && data && <>
        <div className="summary-grid admin-summary"><StatCard label="PATIENT ACCOUNTS" value={data.stats.patients} icon={Users} /><StatCard label="PHARMACIES" value={data.stats.pharmacies} icon={Building2} /><StatCard label="MEDICINE RECORDS" value={data.stats.medicines} icon={Pill} /><StatCard label="RESERVATIONS" value={data.stats.reservations} icon={ClipboardList} /></div>
        <section className="dashboard-panel admin-overview-panel"><div className="panel-heading"><div><span className="eyebrow">Latest activity</span><h2>Recent reservations</h2></div><Link className="text-link" to="/admin/reservations">View all <Activity size={14} /></Link></div>{data.recentReservations.length ? <div className="responsive-table-wrap"><table className="data-table"><thead><tr><th>Reference</th><th>Patient</th><th>Medicine</th><th>Pharmacy</th><th>Status</th></tr></thead><tbody>{data.recentReservations.map((item) => <tr key={item.id}><td>{item.reference}</td><td>{item.patient.name}</td><td>{item.medicine.name}</td><td>{item.pharmacy.name}</td><td><StatusBadge status={item.status} /></td></tr>)}</tbody></table></div> : <div className="empty-inline"><p>No reservations have been created yet.</p></div>}</section>
      </>}
      {section === 'reports' && data && <><div className="summary-grid admin-summary"><StatCard label="RESERVATIONS IN PERIOD" value={data.totalReservations} icon={ClipboardList} />{Object.entries(data.statusCounts).map(([label, value]) => <StatCard key={label} label={label.toUpperCase()} value={value} icon={Activity} />)}</div><section className="dashboard-panel report-chart-panel"><div className="panel-heading"><div><span className="eyebrow">Reservation activity</span><h2>Last 30 days</h2></div><button className="button button-secondary" onClick={() => window.print()}><ArrowDownToLine size={15} /> Export</button></div><div className="admin-report-activity">{data.activity.map((day) => <div key={day.date} title={`${day.count} reservations`}><i style={{ height: `${Math.max(3, day.count / Math.max(1, ...data.activity.map((entry) => entry.count)) * 100)}%` }} /><small>{day.date.slice(5)}</small></div>)}</div><div className="report-categories">{data.categories.length ? data.categories.map((item) => <div className="category-report-row" key={item.category}><strong>{item.category}</strong><span>{item.count}</span></div>) : <p>No category activity in this period.</p>}</div></section></>}
      {['patients', 'pharmacies', 'medicines', 'reservations'].includes(section) && <section className="dashboard-panel admin-table-panel"><div className="panel-heading table-panel-heading"><div><span className="eyebrow">Platform records</span><h2>{page.title}</h2></div><div className="inventory-table-tools"><form className="table-search" onSubmit={(event) => { event.preventDefault(); setSearch(query) }}><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search records" /></form>{section === 'reservations' && <label className="select-with-icon"><span className="sr-only">Filter status</span><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="">All statuses</option>{reservationStatuses.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={14} /></label>}</div></div>
        {loading ? <div className="empty-state table-empty"><p>Loading records...</p></div> : data?.items?.length ? <div className="responsive-table-wrap"><table className="data-table admin-data-table"><thead><tr>{section === 'patients' ? <><th>Patient</th><th>Area</th><th>Reservations</th><th>Status</th><th>Actions</th></> : section === 'pharmacies' ? <><th>Pharmacy</th><th>Location</th><th>Listings</th><th>Available packs</th><th>Status</th><th>Actions</th></> : section === 'medicines' ? <><th>Medicine</th><th>Category</th><th>Listings</th><th>Available packs</th><th>Lowest price</th><th>Actions</th></> : <><th>Reference</th><th>Patient</th><th>Medicine</th><th>Pharmacy</th><th>Quantity</th><th>Status</th><th>Update</th></>}</tr></thead><tbody>{renderRows()}</tbody></table></div> : <div className="empty-state table-empty"><span className="empty-state-icon"><Database /></span><h2>{search ? 'No matching records' : `No ${page.title.toLowerCase()} yet`}</h2><p>{search ? 'Try another search.' : 'Records will appear here as the platform is used.'}</p></div>}
        {data?.pagination && <div className="table-footer"><span>Showing <strong>{data.items.length}</strong> of <strong>{data.pagination.total}</strong> records</span></div>}
      </section>}
    </>}
    {medicineDialog && <CrudModal title={medicineDialog.item ? 'Edit medicine' : 'Add medicine'} description="Save medicine catalogue details to the database." fields={medicineFields} initialValues={medicineDialog.item ?? { image: 'tablet' }} submitLabel={medicineDialog.item ? 'Save changes' : 'Create medicine'} onSubmit={saveMedicine} onClose={() => { if (!saving) setMedicineDialog(null) }} error={error} isSubmitting={saving} />}
  </div>
}
