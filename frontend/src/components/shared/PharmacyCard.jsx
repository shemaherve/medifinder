import { ArrowRight, MapPin, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function PharmacyCard({ pharmacy }) {
  return <article className="pharmacy-card"><div className="pharmacy-avatar pharmacy-card-avatar mint">{pharmacy.initials}</div><div className="pharmacy-card-content"><div className="pharmacy-name-row"><h3>{pharmacy.name}</h3>{pharmacy.verified && <span className="pharmacy-verification"><ShieldCheck size={13} />Verified</span>}</div><p className="pharmacy-location"><MapPin size={14} />{pharmacy.area}</p><div className="pharmacy-card-bottom"><span>{pharmacy.openingHours || 'Hours not provided'}</span><Link className="text-link" to={`/pharmacies/${pharmacy.id}`}>View pharmacy <ArrowRight size={14} /></Link></div></div></article>
}
