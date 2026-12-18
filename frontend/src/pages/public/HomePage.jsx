import { useState } from 'react'
import { ArrowRight, ArrowUpRight, BadgeCheck, Check, Clock3, HeartPulse, MapPin, PackageCheck, Pill, Search, ShieldCheck, Stethoscope, ChevronRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import BrandMark from '../../components/common/BrandMark'
import MedicineCard from '../../components/shared/MedicineCard'
import PharmacyCard from '../../components/shared/PharmacyCard'
import { useCatalog } from '../../hooks/useCatalog'

const steps = [
  { number: '01', icon: Search, title: 'Search what you need', text: 'Find a medicine by name and see which pharmacies have listed it.' },
  { number: '02', icon: MapPin, title: 'Compare available options', text: 'Compare the prices and stock reported by participating pharmacies.' },
  { number: '03', icon: PackageCheck, title: 'Reserve for collection', text: 'Send a reservation request and collect from the pharmacy.' },
]

export default function HomePage() {
  const { items: medicines, pharmacies, loading, error } = useCatalog()
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const search = (event) => {
    event.preventDefault()
    navigate(`/medicines?q=${encodeURIComponent(query)}`)
  }

  return <>
    <section className="hero-section">
      <div className="hero-decor hero-circle" /><div className="hero-decor hero-arch" /><div className="hero-decor hero-orbit" />
      <div className="shell hero-grid">
        <div className="hero-copy">
          <span className="hero-kicker"><span className="kicker-pulse" /> A little closer to feeling better</span>
          <h1>Find your medicine.<br /><span>Feel at ease.</span></h1>
          <p>Search medicines listed by pharmacies, compare prices, and reserve before you go.</p>
          <form className="hero-search" onSubmit={search}>
            <label className="hero-search-field"><Search size={19} /><span className="sr-only">Medicine name</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="What medicine are you looking for?" /><span className="search-shortcut">Medicine name</span></label>
            <button className="button button-primary hero-search-button" type="submit">Find medicine <ArrowRight size={17} /></button>
          </form>
          <div className="hero-trust"><span><Check size={15} /> Free to reserve</span><span><Check size={15} /> Pharmacy listed stock</span><span><Check size={15} /> Pay at collection</span></div>
        </div>
        <div className="hero-visual" aria-label="Medicine photograph">
          <div className="hero-visual-label"><span className="visual-label-dot" /><span><strong>Medicine availability</strong><small>Listings from pharmacies</small></span></div>
          <div className="hero-pill-backdrop" /><div className="hero-pill-shape" />
          <div className="hero-photo-wrap"><img src="https://cdn2.psychologytoday.com/assets/styles/article_inline_half_caption/public/field_blog_entry_images/2018-08/canstockphoto11344077.jpg?itok=oyfVwuBo" alt="Medicine photograph featured in Can Medicine Really Be Trusted?" fetchPriority="high" /></div>
          <div className="hero-location-tag"><span className="location-tag-icon"><Pill size={16} /></span><span><strong>Compare listed medicines</strong><small>Check stock and prices</small></span><span className="tag-check"><Check size={14} /></span></div>
          <div className="hero-spark hero-spark-one" /><div className="hero-spark hero-spark-two" />
        </div>
      </div>
      <div className="shell hero-bottom"><span>Medicine listings from participating pharmacies</span><div>Search <span className="mini-dot" /> Compare <span className="mini-dot" /> Reserve</div></div>
    </section>

    <section className="trust-strip"><div className="shell trust-strip-inner"><div><ShieldCheck size={21} /><span><strong>Pharmacy supplied listings</strong><small>Prices and quantities entered by pharmacies</small></span></div><div><Clock3 size={21} /><span><strong>Check before you travel</strong><small>Contact the pharmacy if stock has changed</small></span></div><div><HeartPulse size={21} /><span><strong>Made for Rwanda</strong><small>Helping patients connect with pharmacies</small></span></div></div></section>

    <section className="section-block how-section" id="how-it-works"><div className="shell"><div className="section-heading centered-heading"><span className="eyebrow">A simpler way to find medicine</span><h2>From search to collection,<br /><span>care made easier.</span></h2><p>Compare medicine listings and send a reservation request.</p></div><div className="steps-grid">{steps.map(({ number, icon: Icon, title, text }) => <article className="step-item" key={number}><span className="step-number">{number}</span><span className="step-icon"><Icon size={22} /></span><h3>{title}</h3><p>{text}</p>{number !== '03' && <span className="step-connector" />}</article>)}</div></div></section>

    <section className="section-block featured-section"><div className="shell"><div className="section-heading section-heading-row"><div><span className="eyebrow">Medicine catalogue</span><h2>Available medicines</h2><p>Only medicines currently listed in pharmacy inventory appear here.</p></div><Link className="text-link section-heading-link" to="/medicines">Browse medicines <ArrowRight size={16} /></Link></div>{error && <p className="form-error" role="alert">{error}</p>}{loading ? <div className="empty-inline"><p>Loading medicine listings...</p></div> : medicines.length ? <div className="medicine-card-grid">{medicines.slice(0, 3).map((medicine) => <MedicineCard key={medicine.id} medicine={medicine} featured />)}</div> : <div className="empty-state"><span className="empty-state-icon"><Search /></span><h2>No medicines listed yet</h2><p>Medicine listings will appear here after a pharmacy adds its inventory.</p></div>}</div></section>

    <section className="section-block pharmacies-section" id="pharmacies"><div className="shell"><div className="section-heading section-heading-row"><div><span className="eyebrow">Pharmacy partners</span><h2>Pharmacies with available stock</h2><p>These pharmacies have active medicine listings.</p></div><Link className="text-link section-heading-link" to="/pharmacies">Explore pharmacies <ArrowRight size={16} /></Link></div>{loading ? <div className="empty-inline"><p>Loading pharmacy listings...</p></div> : pharmacies.length ? <div className="pharmacy-grid">{pharmacies.slice(0, 3).map((pharmacy) => <PharmacyCard key={pharmacy.id} pharmacy={pharmacy} />)}</div> : <div className="empty-state"><span className="empty-state-icon"><MapPin /></span><h2>No pharmacy listings yet</h2><p>Pharmacies will appear when they publish available stock.</p></div>}</div></section>

    <section className="why-section" id="about"><div className="shell why-grid"><div className="why-visual"><div className="why-note why-note-top"><BadgeCheck size={18} /><span><strong>Pharmacy supplied</strong><small>Inventory is managed by partners</small></span></div><div className="why-map"><span className="map-road road-a" /><span className="map-road road-b" /><span className="map-road road-c" /><span className="map-park" /></div><div className="why-note why-note-bottom"><span className="why-distance"><Pill size={20} /></span><span><strong>Compare available stock</strong><small>Review listings before you travel</small></span></div></div><div className="why-copy"><span className="eyebrow">Why MedFinder</span><h2>Because getting well<br />should feel <span>simpler.</span></h2><p>MedFinder connects patients and pharmacies so you can spend less time searching and more time taking care of yourself.</p><div className="why-points"><div><span className="why-point-icon"><ShieldCheck size={18} /></span><span><strong>Know before you go</strong><small>Check the stock and pricing listed by pharmacies.</small></span></div><div><span className="why-point-icon"><MapPin size={18} /></span><span><strong>Find a pharmacy</strong><small>See the address provided in its profile.</small></span></div><div><span className="why-point-icon"><HeartPulse size={18} /></span><span><strong>Keep your care moving</strong><small>Send a reservation request for collection.</small></span></div></div></div></div></section>

    <section className="cta-section"><div className="shell cta-inner"><div className="cta-decoration"><span /><span /><span /></div><div className="cta-copy"><span className="eyebrow">A healthier day starts here</span><h2>Find what you need,<br />with a little more <em>ease.</em></h2><p>Join MedFinder and make your next pharmacy trip a little simpler.</p><div className="cta-actions"><Link className="button button-white" to="/register/patient">Get started for free <ArrowUpRight size={17} /></Link><Link className="cta-partner-link" to="/register/pharmacy">I'm a pharmacy <ChevronRight size={15} /></Link></div></div><div className="cta-mark"><BrandMark compact inverse /><span>care<br />within<br />reach.</span></div></div></section>

    <div className="shell home-bottom-note"><Stethoscope size={17} /><span>MedFinder helps you locate and reserve medicine. For medical advice, consult a qualified healthcare professional.</span><Link to="/medicines">Start searching <ArrowRight size={14} /></Link></div>
  </>
}
