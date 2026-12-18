import { useState } from 'react'
import { AlertCircle, Check, ChevronLeft, ChevronRight, Clock3, MapPin, Minus, Plus, X } from 'lucide-react'
import { formatRwf } from '../../utils/format'
import { reservationApi } from '../../services/reservationApi'
import MedicineArtwork from './MedicineArtwork'

export default function ReservationModal({ medicine, initialPharmacy, onClose }) {
  const initialOffer = medicine.offers.find((item) => item.pharmacyId === initialPharmacy?.id) ?? medicine.offers[0]
  const [pharmacyId, setPharmacyId] = useState(initialOffer?.pharmacyId ?? '')
  const [quantity, setQuantity] = useState(1)
  const [step, setStep] = useState(0)
  const [confirmation, setConfirmation] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const offer = medicine.offers.find((item) => item.pharmacyId === pharmacyId)
  const pharmacy = offer?.pharmacy

  const confirmReservation = async () => {
    if (!offer?.listingId) {
      setError('This listing is not connected to the reservation service yet.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const result = await reservationApi.create({ listingId: offer.listingId, quantity })
      setConfirmation(result.item)
      setStep(2)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="reservation-modal" role="dialog" aria-modal="true" aria-labelledby="reserve-title">
      <button className="icon-button modal-close" type="button" onClick={onClose} aria-label="Close reservation"><X /></button>
      {confirmation ? <div className="confirmation-state"><span className="confirmation-check"><Check size={28} /></span><span className="eyebrow">Reservation received</span><h2 id="reserve-title">You’re one step closer.</h2><p>{pharmacy?.name} received your request. Keep the reference number handy when you collect.</p><div className="confirmation-reference"><span>Reference number</span><strong>{confirmation.reference}</strong></div><div className="confirmation-summary"><div><span>Medicine</span><strong>{medicine.name}</strong></div><div><span>Collection at</span><strong>{pharmacy?.name}</strong></div><div><span>Quantity</span><strong>{quantity} pack{quantity > 1 ? 's' : ''}</strong></div><div><span>Estimated total</span><strong>{formatRwf(confirmation.total)}</strong></div></div><button className="button button-primary button-full" onClick={onClose}>Done</button></div> : <>
        <div className="modal-heading"><span className="eyebrow">Reserve medicine · {step + 1} of 2</span><h2 id="reserve-title">{step === 0 ? 'Choose where to collect' : 'Review your reservation'}</h2><p>Reservations are free. Pay at the pharmacy when you collect.</p></div>
        <div className="modal-medicine"><MedicineArtwork type={medicine.image} small /><div><strong>{medicine.name}</strong><span>{medicine.form} · {medicine.category}</span></div></div>
        {step === 0 ? <div className="reserve-step"><span className="field-label">Select a pharmacy</span><div className="pharmacy-select-list">{medicine.offers.map((item) => {
          const place = item.pharmacy
          if (!place) return null
          return <button type="button" key={item.listingId ?? item.pharmacyId} className={'pharmacy-option' + (pharmacyId === item.pharmacyId ? ' selected' : '')} onClick={() => { setPharmacyId(item.pharmacyId); setQuantity(1) }}><span className={'pharmacy-avatar ' + (place.color || 'mint')}>{place.initials || place.name.slice(0, 2).toUpperCase()}</span><span className="pharmacy-option-main"><strong>{place.name}</strong><small><MapPin size={12} />{place.distance == null ? place.area : place.distance + ' km · ' + place.area} · {item.quantity} in stock</small></span><span className="pharmacy-option-price">{formatRwf(item.price)}</span><span className="radio-dot" /></button>
        })}</div><label className="field-label quantity-label">Quantity</label><div className="quantity-picker"><button className="icon-button" type="button" onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="Decrease quantity"><Minus size={16} /></button><strong>{quantity}</strong><button className="icon-button" type="button" onClick={() => setQuantity(Math.min(offer?.quantity ?? 1, quantity + 1))} aria-label="Increase quantity"><Plus size={16} /></button><span>Available: {offer?.quantity ?? 0}</span></div><div className="modal-total"><span>Estimated total</span><strong>{formatRwf((offer?.price ?? 0) * quantity)}</strong></div>{error && <p className="form-error" role="alert"><AlertCircle size={15} />{error}</p>}<button className="button button-primary button-full" disabled={!offer || offer.quantity < quantity} onClick={() => { setError(''); setStep(1) }}>Review reservation <ChevronRight size={17} /></button></div> : <div className="reserve-step"><div className="review-note"><Clock3 size={17} /><span>The pharmacy will review your request. The listed quantity is held while the request is active.</span></div><div className="review-details"><div><span>Medicine</span><strong>{medicine.name}</strong></div><div><span>Collect from</span><strong>{pharmacy?.name}</strong></div><div><span>Quantity</span><strong>{quantity} pack{quantity > 1 ? 's' : ''}</strong></div><div><span>Estimated total</span><strong>{formatRwf((offer?.price ?? 0) * quantity)}</strong></div></div>{error && <p className="form-error" role="alert"><AlertCircle size={15} />{error}</p>}<div className="modal-actions"><button className="button button-secondary" disabled={saving} onClick={() => setStep(0)}><ChevronLeft size={16} /> Back</button><button className="button button-primary" disabled={saving} onClick={confirmReservation}>{saving ? 'Submitting…' : 'Confirm reservation'} {!saving && <Check size={16} />}</button></div></div>}
      </>}
    </section>
  </div>
}
