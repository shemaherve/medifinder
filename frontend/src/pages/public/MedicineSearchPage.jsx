import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, ArrowDownWideNarrow, ArrowRight, Check, Filter, MapPin, Search, ShieldCheck, SlidersHorizontal, X } from 'lucide-react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'
import { formatRwf } from '../../utils/format'
import MedicineArtwork from '../../components/shared/MedicineArtwork'
import ReservationModal from '../../components/shared/ReservationModal'
import { reservationApi } from '../../services/reservationApi'

const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function OfferResult({ medicine, onReserve }) {
  const cheapest = Math.min(...medicine.offers.map(({ price }) => price))
  return <article className="offer-result"><div className="offer-medicine"><MedicineArtwork type={medicine.image} small /><div><span className="medicine-category">{medicine.category}</span><h3>{medicine.name}</h3><p>{medicine.description}</p><small>{medicine.form} · {medicine.offers.length} nearby pharmacies</small></div></div><div className="offer-list">{medicine.offers.slice().sort((a, b) => a.price - b.price).map((offer) => {
    const pharmacy = offer.pharmacy
    if (!pharmacy) return null
    const location = pharmacy.distance == null ? pharmacy.area : pharmacy.area + ' · ' + pharmacy.distance + ' km'
    return <div className="offer-row" key={offer.listingId}><div className={'pharmacy-avatar ' + (pharmacy.color || 'mint')}>{pharmacy.initials}</div><div className="offer-pharmacy-name"><strong>{pharmacy.name}</strong><span><MapPin size={12} />{location}</span><small className="pharmacy-verification"><ShieldCheck size={12} />{pharmacy.verified ? 'Verified pharmacy' : 'Verification pending'}</small></div><div className="offer-stock"><strong>{offer.quantity} packs</strong><span className={offer.quantity > 0 ? 'stock-available' : 'stock-unavailable'}><i />{offer.quantity > 0 ? 'In stock' : 'Out of stock'}</span></div><strong className="offer-price">{formatRwf(offer.price)}<small>/ pack</small></strong><button className="button button-secondary button-small" disabled={offer.quantity < 1} onClick={() => onReserve(medicine, pharmacy)}>Reserve <ArrowRight size={14} /></button></div>
  })}<div className="offer-best"><span><Check size={13} /> Lowest price</span><strong>{formatRwf(cheapest)}</strong><small>Compare before you reserve. Pay at collection.</small></div></div></article>
}

export default function MedicineSearchPage() {
  const { medicineId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { announce } = useApp()
  const { user } = useAuth()
  const queryParam = new URLSearchParams(location.search).get('q') ?? ''
  const [medicines, setMedicines] = useState([])
  const [pharmacies, setPharmacies] = useState([])
  const [query, setQuery] = useState(queryParam)
  const [category, setCategory] = useState('All categories')
  const [availability, setAvailability] = useState('Any availability')
  const [maxPrice, setMaxPrice] = useState('')
  const [distance, setDistance] = useState('Any distance')
  const [sort, setSort] = useState('Recommended')
  const [reserveTarget, setReserveTarget] = useState(null)
  const [mobileFilters, setMobileFilters] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const hasDistanceData = pharmacies.some((pharmacy) => Number.isFinite(pharmacy.distance))

  useEffect(() => {
    let active = true
    reservationApi.catalog()
      .then((result) => {
        if (!active) return
        setMedicines(result.items)
        setPharmacies(result.pharmacies)
      })
      .catch((requestError) => { if (active) setError(requestError.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const categories = ['All categories', ...new Set(medicines.map((item) => item.category))]
  const selectedMedicine = medicineId
    ? medicines.find((item) => item.id === medicineId || slug(item.name) === medicineId)
    : null
  const filtered = useMemo(() => {
    let list = medicineId
      ? medicines.filter((item) => item.id === medicineId || slug(item.name) === medicineId)
      : medicines.filter((item) => (item.name + ' ' + (item.generic || '') + ' ' + item.category).toLowerCase().includes(query.toLowerCase()))
    list = list.filter((item) => category === 'All categories' || item.category === category)
      .filter((item) => !maxPrice || Math.min(...item.offers.map(({ price }) => price)) <= Number(maxPrice))
      .filter((item) => availability === 'Any availability' || (availability === 'In stock' ? item.offers.some((offer) => offer.quantity > 0) : item.offers.some((offer) => offer.quantity <= 10)))
      .filter((item) => distance === 'Any distance' || item.offers.some((offer) => Number.isFinite(offer.pharmacy?.distance) && offer.pharmacy.distance <= Number(distance)))
    if (sort === 'Lowest price') list = list.slice().sort((a, b) => Math.min(...a.offers.map((offer) => offer.price)) - Math.min(...b.offers.map((offer) => offer.price)))
    if (sort === 'Nearest' && hasDistanceData) list = list.slice().sort((a, b) => Math.min(...a.offers.map((offer) => offer.pharmacy?.distance ?? Infinity)) - Math.min(...b.offers.map((offer) => offer.pharmacy?.distance ?? Infinity)))
    return list
  }, [medicines, medicineId, query, category, maxPrice, availability, distance, sort, hasDistanceData])
  const title = selectedMedicine ? selectedMedicine.name : query ? 'Results for “' + query + '”' : 'Find your medicine'

  const startReservation = (medicine, pharmacy) => {
    if (!user) {
      navigate('/login', { state: { from: location.pathname + location.search } })
      return
    }
    if (user.role !== 'patient') {
      announce('Sign in with a patient account to reserve medicine.')
      return
    }
    setReserveTarget({ medicine, pharmacy })
  }

  return <div className="search-page"><div className="search-page-heading"><div className="shell"><div className="breadcrumbs public-breadcrumbs"><a href="/">Home</a><span>/</span><strong>Find medicines</strong></div><span className="eyebrow">Your medicine, within reach</span><h1>{title}</h1><p>Compare availability and prices at participating pharmacies.</p><form className="discovery-search" onSubmit={(event) => { event.preventDefault(); navigate('/medicines?q=' + encodeURIComponent(query)) }}><Search size={19} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search medicine name or category" aria-label="Search medicines" /><button className="button button-primary" type="submit">Search <ArrowRight size={15} /></button></form></div></div><div className="shell search-layout"><aside className={'search-filters' + (mobileFilters ? ' filters-open' : '')}><div className="filter-heading"><h2><SlidersHorizontal size={17} />Filters</h2><button className="filter-reset" onClick={() => { setCategory('All categories'); setAvailability('Any availability'); setMaxPrice(''); setDistance('Any distance') }}>Reset</button><button className="icon-button filter-close" onClick={() => setMobileFilters(false)} aria-label="Close filters"><X size={18} /></button></div><label className="field-label" htmlFor="filter-category">Category</label><select id="filter-category" value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select><label className="field-label" htmlFor="filter-price">Maximum price</label><div className="filter-price-input"><input id="filter-price" type="number" min="0" placeholder="Any price" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} /><span>RWF</span></div><label className="field-label" htmlFor="filter-availability">Availability</label><select id="filter-availability" value={availability} onChange={(event) => setAvailability(event.target.value)}><option>Any availability</option><option>In stock</option><option>Low stock</option></select>{hasDistanceData && <><label className="field-label" htmlFor="filter-distance">Distance</label><select id="filter-distance" value={distance} onChange={(event) => setDistance(event.target.value)}><option>Any distance</option><option value="2">Within 2 km</option><option value="5">Within 5 km</option><option value="10">Within 10 km</option></select></>}<div className="filter-tip"><MapPin size={16} /><span>{hasDistanceData ? 'Showing pharmacies near your selected location.' : 'Pharmacy addresses are shown. Distance estimates are not available yet.'}</span></div></aside>{mobileFilters && <button className="filters-backdrop" onClick={() => setMobileFilters(false)} aria-label="Close filters" />}
      <section className="search-results"><div className="results-toolbar"><div><strong>{filtered.length}</strong> medicines found <span className="results-near"><MapPin size={13} />Pharmacy inventory</span></div><div className="results-actions"><button className="button button-secondary mobile-filter-trigger" onClick={() => setMobileFilters(true)}><Filter size={15} /> Filters</button><label><ArrowDownWideNarrow size={16} /><span className="sr-only">Sort by</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option>Recommended</option><option>Lowest price</option>{hasDistanceData && <option>Nearest</option>}</select></label></div></div>
        {error && <div className="form-error" role="alert"><AlertCircle size={16} />{error}</div>}
        {loading ? <div className="empty-state search-empty"><p>Loading available medicines…</p></div> : filtered.length ? <div className="offer-results">{filtered.map((medicine) => <OfferResult key={medicine.id} medicine={medicine} onReserve={startReservation} />)}</div> : <div className="empty-state search-empty"><span className="empty-state-icon"><Search /></span><h2>{query || medicineId ? 'No medicines found' : 'No active medicine listings yet'}</h2><p>{query || medicineId ? 'Try another medicine name or widen your filters.' : 'Pharmacy inventory will appear here as partner pharmacies list their stock.'}</p>{(query || category !== 'All categories' || maxPrice || availability !== 'Any availability') && <button className="button button-secondary" onClick={() => { setQuery(''); setCategory('All categories'); setAvailability('Any availability'); setMaxPrice(''); setDistance('Any distance'); navigate('/medicines') }}>Clear search and filters</button>}</div>}
      </section></div>{reserveTarget && <ReservationModal medicine={reserveTarget.medicine} initialPharmacy={reserveTarget.pharmacy} onClose={() => setReserveTarget(null)} />}</div>
}
