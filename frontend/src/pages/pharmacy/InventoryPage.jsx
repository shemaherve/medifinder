import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertCircle, ChevronDown, PackageOpen, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { formatRwf } from '../../utils/format'
import MedicineArtwork from '../../components/shared/MedicineArtwork'
import CrudModal from '../../components/shared/CrudModal'
import { pharmacyApi } from '../../services/pharmacyApi'

const categories = ['Pain relief', 'Antibiotics', 'Vitamins', 'Allergy', 'First aid', 'Cold & flu', 'Other']

export default function InventoryPage() {
  const { announce } = useApp()
  const [items, setItems] = useState([])
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All stock')
  const [editing, setEditing] = useState(null)
  const [addMode, setAddMode] = useState(false)
  const [loading, setLoading] = useState(true)
  const [pageError, setPageError] = useState('')
  const [modalError, setModalError] = useState('')
  const [saving, setSaving] = useState(false)

  const loadInventory = useCallback(async () => {
    setLoading(true)
    setPageError('')
    try {
      const result = await pharmacyApi.inventory()
      setItems(result.items)
    } catch (error) {
      setPageError(error.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadInventory() }, [loadInventory])

  const visibleItems = useMemo(() => items.filter((item) => {
    const matchesSearch = `${item.medicine.name} ${item.medicine.generic ?? ''} ${item.medicine.category}`.toLowerCase().includes(query.toLowerCase())
    const matchesStock = filter === 'All stock'
      || (filter === 'In stock' && item.quantity > 0)
      || (filter === 'Low stock' && item.quantity > 0 && item.quantity <= 10)
      || (filter === 'Out of stock' && item.quantity === 0)
    return matchesSearch && matchesStock
  }), [items, query, filter])

  const listingFields = addMode ? [
    { name: 'name', label: 'Medicine name', placeholder: 'Enter medicine name' },
    { name: 'generic', label: 'Generic name', required: false, placeholder: 'Optional' },
    { name: 'category', label: 'Category', type: 'select', options: categories },
    { name: 'form', label: 'Pack or form', placeholder: 'Enter pack size or form' },
    { name: 'description', label: 'Description', type: 'textarea', required: false, placeholder: 'Short description for patients' },
    { name: 'price', label: 'Price per pack (RWF)', type: 'number', min: 1, step: 1 },
    { name: 'quantity', label: 'Available packs', type: 'number', min: 0, step: 1 },
  ] : [
    { name: 'price', label: 'Price per pack (RWF)', type: 'number', min: 1, step: 1 },
    { name: 'quantity', label: 'Available packs', type: 'number', min: 0, step: 1 },
  ]

  const saveListing = async (values) => {
    setSaving(true)
    setModalError('')
    try {
      if (addMode) {
        await pharmacyApi.createListing({
          name: values.name,
          generic: values.generic,
          category: values.category,
          form: values.form,
          description: values.description,
          price: Number(values.price),
          quantity: Number(values.quantity),
        })
        announce('Medicine added to your inventory.')
      } else if (editing) {
        await pharmacyApi.updateListing(editing.id, { price: Number(values.price), quantity: Number(values.quantity) })
        announce(`${editing.medicine.name} listing updated.`)
      }
      setEditing(null)
      setAddMode(false)
      await loadInventory()
    } catch (error) {
      setModalError(error.message)
    } finally {
      setSaving(false)
    }
  }

  const removeListing = async (item) => {
    if (!window.confirm(`Remove ${item.medicine.name} from your active inventory? Its reservation history will be kept.`)) return
    setPageError('')
    try {
      await pharmacyApi.removeListing(item.id)
      announce(`${item.medicine.name} removed from active inventory.`)
      await loadInventory()
    } catch (error) {
      setPageError(error.message)
    }
  }

  const stats = [
    ['Total listings', items.length],
    ['In stock', items.filter((item) => item.quantity > 0).length],
    ['Low stock', items.filter((item) => item.quantity > 0 && item.quantity <= 10).length],
    ['Out of stock', items.filter((item) => item.quantity === 0).length],
  ]

  return <div className="dashboard-page">
    <div className="page-heading"><div><span className="eyebrow">Keep your stock current</span><h1>Medicine inventory</h1><p>Update the prices and quantities patients see when they search.</p></div><button className="button button-primary" onClick={() => { setModalError(''); setAddMode(true) }}><Plus size={17} /> Add medicine</button></div>
    <div className="inventory-stats">{stats.map(([label, count]) => <div key={label}><span>{label}</span><strong>{count}</strong></div>)}</div>
    {pageError && <div className="form-error" role="alert"><AlertCircle size={16} />{pageError}<button className="text-link" onClick={loadInventory}>Retry</button></div>}
    <section className="dashboard-panel inventory-table-panel">
      <div className="panel-heading table-panel-heading"><div><span className="eyebrow">Your medicine listings</span><h2>Inventory</h2></div><div className="inventory-table-tools"><label className="table-search"><Search size={15} /><input placeholder="Search inventory" value={query} onChange={(event) => setQuery(event.target.value)} /></label><label className="select-with-icon"><span className="sr-only">Filter stock</span><select value={filter} onChange={(event) => setFilter(event.target.value)}><option>All stock</option><option>In stock</option><option>Low stock</option><option>Out of stock</option></select><ChevronDown size={14} /></label></div></div>
      {loading ? <div className="empty-state table-empty"><p>Loading inventory…</p></div> : visibleItems.length ? <div className="responsive-table-wrap"><table className="data-table inventory-table"><thead><tr><th>Medicine</th><th>Category</th><th>Price / pack</th><th>Quantity available</th><th>Availability</th><th>Actions</th></tr></thead><tbody>{visibleItems.map((item) => <tr key={item.id}><td><div className="table-medicine"><MedicineArtwork type={item.medicine.image} small /><span><strong>{item.medicine.name}</strong><small>{item.medicine.form}</small></span></div></td><td><span className="table-category">{item.medicine.category}</span></td><td><strong>{formatRwf(item.price)}</strong></td><td>{item.quantity}</td><td><span className={`stock-available${item.quantity === 0 ? ' stock-unavailable' : item.quantity <= 10 ? ' stock-low' : ''}`}><i />{item.quantity === 0 ? 'Out of stock' : item.quantity <= 10 ? 'Low stock' : 'In stock'}</span></td><td><div className="crud-row-actions"><button className="table-action-link" onClick={() => { setModalError(''); setEditing(item) }}><Pencil /> Edit</button><button className="table-action-delete" onClick={() => removeListing(item)}><Trash2 /> Remove</button></div></td></tr>)}</tbody></table></div> : <div className="empty-state table-empty"><span className="empty-state-icon"><PackageOpen /></span><h2>{items.length ? 'No matching medicine' : 'Your inventory is empty'}</h2><p>{items.length ? 'Try another medicine name or stock filter.' : 'Add a medicine with its price and quantity to make it available to patients.'}</p>{!items.length && <button className="button button-primary" onClick={() => { setModalError(''); setAddMode(true) }}><Plus size={16} /> Add a medicine</button>}</div>}
    </section>
    {(editing || addMode) && <CrudModal title={addMode ? 'Add a medicine listing' : 'Update listing'} description={addMode ? 'Create or select a medicine and publish its price and stock.' : `Update the price and stock for ${editing.medicine.name}.`} fields={listingFields} initialValues={addMode ? {} : { price: editing.price, quantity: editing.quantity }} submitLabel={addMode ? 'Add to inventory' : 'Save listing'} onSubmit={saveListing} onClose={() => { if (saving) return; setEditing(null); setAddMode(false); setModalError('') }} error={modalError} isSubmitting={saving} />}
  </div>
}
