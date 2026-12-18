import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft, ShieldCheck } from 'lucide-react'

export default function LegalPage() {
  const { pathname } = useLocation()
  const privacy = pathname === '/privacy'
  return <section className="legal-page"><div className="legal-card">
    <Link className="back-link" to="/"><ArrowLeft size={15} /> Back to MedFinder</Link>
    <span className="legal-icon"><ShieldCheck size={21} /></span><span className="eyebrow">MedFinder Rwanda</span>
    <h1>{privacy ? 'Privacy notice' : 'Terms of service'}</h1>
    <div className="legal-copy">
      {privacy ? <>
        <h2>Information used by MedFinder</h2>
        <p>MedFinder stores account and profile details to provide sign-in and pharmacy workspace features. When a patient reserves medicine, the reservation and its status are stored so the patient and pharmacy can manage the request.</p>
        <h2>Account security</h2>
        <p>Passwords are stored as one-way hashes. Sign-in sessions are managed with a browser cookie.</p>
      </> : <>
        <h2>Pharmacy listings</h2>
        <p>Pharmacies provide their own medicine descriptions, prices, quantities, addresses, and opening hours. Availability can change; contact the pharmacy to confirm before travelling.</p>
        <h2>Reservations and medical advice</h2>
        <p>A reservation is a request to a pharmacy and is not a medical recommendation. Confirm medicine use with a qualified pharmacist or healthcare professional.</p>
      </>}
      <h2>Questions</h2><p>For questions about MedFinder, contact <a href="mailto:hello@medfinder.rw">hello@medfinder.rw</a>.</p>
    </div>
    <Link className="button button-primary" to="/register/patient">Create an account</Link>
  </div></section>
}
