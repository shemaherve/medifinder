import { ArrowLeft, Check, Clock3, MapPin, Phone, ShieldCheck } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { formatRwf } from '../../utils/format'
import MedicineArtwork from '../../components/shared/MedicineArtwork'
import { useCatalog } from '../../hooks/useCatalog'

export default function PharmacyDetailsPage() {
  const { pharmacyId } = useParams()
  const { items: medicines, pharmacies, loading, error } = useCatalog()
  const pharmacy = pharmacies.find((item) => item.id === pharmacyId)
  const stock = medicines.flatMap((medicine) => medicine.offers
    .filter((offer) => offer.pharmacyId === pharmacyId)
    .map((offer) => ({ medicine, offer })))

  if (loading) return <div className="shell empty-state"><p>Loading pharmacy information...</p></div>
  if (error) return <div className="shell empty-state"><h1>Pharmacy information unavailable</h1><p>{error}</p><Link to="/pharmacies">Back to pharmacies</Link></div>
  if (!pharmacy) return <div className="shell empty-state"><h1>Pharmacy not found</h1><p>This pharmacy has no currently available medicine listings.</p><Link to="/pharmacies">Back to pharmacies</Link></div>

  return <div className="pharmacy-details-page"><div className="shell">
    <div className="breadcrumbs public-breadcrumbs"><Link to="/">Home</Link><span>/</span><Link to="/pharmacies">Pharmacies</Link><span>/</span><strong>{pharmacy.name}</strong></div>
    <Link className="back-link" to="/pharmacies"><ArrowLeft size={15} /> Back to pharmacies</Link>
    <section className="pharmacy-profile-hero"><div className="pharmacy-profile-main"><div className="pharmacy-avatar pharmacy-profile-avatar mint">{pharmacy.initials}</div><div><span className="eyebrow">Pharmacy profile</span><h1>{pharmacy.name}</h1><div className="profile-meta"><span><MapPin size={15} />{pharmacy.address}, {pharmacy.district}</span>{pharmacy.verified && <span><ShieldCheck size={15} />Verified pharmacy</span>}</div></div></div></section>
    <div className="pharmacy-details-grid">
      <section className="pharmacy-inventory-section"><div className="section-heading section-heading-row"><div><span className="eyebrow">Available inventory</span><h2>Medicine at this pharmacy</h2></div><span className="inventory-count">{stock.length} listings</span></div>
        {stock.length ? <div className="pharmacy-stock-list">{stock.map(({ medicine, offer }) => <article className="pharmacy-stock-row" key={offer.listingId}><MedicineArtwork type={medicine.image} small /><div className="stock-medicine-info"><strong>{medicine.name}</strong><span>{medicine.form} · {medicine.category}</span></div><div className="stock-quantity"><span className="stock-available"><i />{offer.quantity} packs available</span></div><strong className="stock-price">{formatRwf(offer.price)}</strong><Link className="button button-primary button-small" to={`/medicines?q=${encodeURIComponent(medicine.name)}`}>Reserve</Link></article>)}</div> : <div className="empty-state"><h2>No medicine currently listed</h2><p>This pharmacy has no available inventory at the moment.</p></div>}
      </section>
      <aside className="pharmacy-side-info"><div className="map-panel pharmacy-map"><MapPin size={23} /><strong>{pharmacy.address}</strong><span>{pharmacy.district}</span><small>Map coordinates have not been provided.</small></div><div className="pharmacy-info-card"><h3>Contact information</h3>{pharmacy.openingHours && <div className="info-line"><Clock3 size={17} /><span><strong>Opening hours</strong><small>{pharmacy.openingHours}</small></span></div>}<div className="info-line"><MapPin size={17} /><span><strong>Address</strong><small>{pharmacy.address}, {pharmacy.district}</small></span></div>{pharmacy.phone && <div className="info-line"><Phone size={17} /><span><strong>Call pharmacy</strong><a href={`tel:${pharmacy.phone.replaceAll(' ', '')}`}>{pharmacy.phone}</a></span></div>}<div className="pharmacy-trust-note"><Check size={15} />Stock shown is supplied by the pharmacy.</div></div></aside>
    </div>
  </div></div>
}
