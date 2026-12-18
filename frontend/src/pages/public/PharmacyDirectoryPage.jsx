import { useMemo, useState } from 'react'
import { ArrowRight, MapPin, Search, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCatalog } from '../../hooks/useCatalog'

export default function PharmacyDirectoryPage() {
  const { pharmacies, loading, error } = useCatalog()
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const visible = useMemo(() => pharmacies
    .filter((pharmacy) => `${pharmacy.name} ${pharmacy.area} ${pharmacy.address}`.toLowerCase().includes(query.toLowerCase()))
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name)), [pharmacies, query])
  const selected = visible.find((item) => item.id === selectedId) ?? visible[0]

  return <div className="directory-page">
    <div className="directory-heading"><div className="shell">
      <div className="breadcrumbs public-breadcrumbs"><Link to="/">Home</Link><span>/</span><strong>Find pharmacies</strong></div>
      <span className="eyebrow">Care around the corner</span><h1>Find a pharmacy</h1><p>Pharmacies appear here when they have active medicine listings.</p>
      <label className="directory-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by pharmacy or neighbourhood" /><span className="sr-only">Search pharmacies</span></label>
    </div></div>
    <div className="shell directory-layout">
      <section className="directory-list">
        <div className="directory-list-heading"><span><strong>{loading ? '...' : visible.length}</strong> pharmacies</span></div>
        {error && <p className="form-error" role="alert">{error}</p>}
        {loading ? <div className="empty-state"><p>Loading pharmacy listings...</p></div> : visible.length ? visible.map((pharmacy) => <article className={`directory-pharmacy${selected?.id === pharmacy.id ? ' selected-pharmacy' : ''}`} key={pharmacy.id} onMouseEnter={() => setSelectedId(pharmacy.id)}>
          <div className="pharmacy-avatar mint">{pharmacy.initials}</div>
          <div className="directory-pharmacy-body"><div className="directory-name-row"><h2>{pharmacy.name}</h2>{pharmacy.verified && <span className="pharmacy-verification"><ShieldCheck size={13} /> Verified</span>}</div>
            <p><MapPin size={13} />{pharmacy.area}</p><div className="directory-pharmacy-meta"><span>{pharmacy.address}</span>{pharmacy.openingHours && <span>{pharmacy.openingHours}</span>}</div>
            <Link className="text-link" to={`/pharmacies/${pharmacy.id}`}>View pharmacy <ArrowRight size={14} /></Link>
          </div></article>) : <div className="empty-state"><span className="empty-state-icon"><Search /></span><h2>{query ? 'No matching pharmacies' : 'No pharmacy listings yet'}</h2><p>{query ? 'Try another pharmacy name or neighbourhood.' : 'Pharmacies will appear here when they publish available medicine stock.'}</p>{query && <button className="button button-secondary" onClick={() => setQuery('')}>Clear search</button>}</div>}
      </section>
      <aside className="directory-map-column">
        <div className="directory-map map-panel directory-map-empty"><MapPin size={26} /><strong>{selected?.name ?? 'Pharmacy locations'}</strong><span>{selected ? selected.address + ', ' + selected.district : 'No pharmacy locations are available yet.'}</span><small>Map coordinates have not been provided.</small></div>
        {selected && <div className="directory-selected-card"><div className="pharmacy-avatar mint">{selected.initials}</div><div><strong>{selected.name}</strong><span>{selected.area}</span><Link to={`/pharmacies/${selected.id}`}>View details <ArrowRight size={13} /></Link></div></div>}
      </aside>
    </div>
  </div>
}
