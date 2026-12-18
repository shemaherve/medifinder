import { useRef, useState } from 'react'
import { Check, ImagePlus, MapPin, Save, ShieldCheck } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'
import { uploadApi } from '../../services/uploadApi'

export default function PatientProfilePage({ pharmacy = false }) {
  const { announce } = useApp()
  const { user, updateProfile } = useAuth()
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [photoUploading, setPhotoUploading] = useState(false)
  const [error, setError] = useState('')
  const photoInput = useRef(null)
  const profile = user?.pharmacy
  const displayName = pharmacy ? profile?.name : user?.name
  const initials = displayName?.trim().split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase() ?? ''
  const photoUrl = pharmacy ? profile?.photoUrl : user?.avatarUrl

  const handlePhotoChange = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError('')
    setPhotoUploading(true)
    try {
      const image = await uploadApi.image(file, pharmacy ? 'pharmacy-photo' : 'avatar')
      await updateProfile(pharmacy ? { photoUrl: image.url } : { avatarUrl: image.url })
      announce('Your photo has been updated.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setPhotoUploading(false)
    }
  }

  const handleSave = async (event) => {
    event.preventDefault()
    setSaving(true)
    setSaved(false)
    setError('')
    const values = Object.fromEntries(new FormData(event.currentTarget).entries())
    const details = pharmacy
      ? { name: values.name.trim(), businessName: values.businessName.trim(), phone: values.phone.trim(), district: values.district.trim(), address: values.address.trim(), openingHours: values.openingHours.trim() }
      : { name: values.name.trim(), phone: values.phone.trim(), area: values.area.trim() }
    try {
      await updateProfile(details)
      setSaved(true)
      announce('Your profile has been updated.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  if (!user) return <div className="dashboard-page empty-state"><h1>Profile unavailable</h1><p>Your account information could not be loaded.</p></div>

  return <div className="dashboard-page">
    <div className="page-heading"><div><span className="eyebrow">{pharmacy ? 'Your business information' : 'Your personal details'}</span><h1>{pharmacy ? 'Pharmacy profile' : 'Profile settings'}</h1><p>{pharmacy ? 'Keep your pharmacy information accurate for patients.' : 'Manage your account information and contact details.'}</p></div><span className="profile-verified"><ShieldCheck size={16} />{pharmacy ? profile?.verified ? 'Verified pharmacy' : 'Verification pending' : 'Account protected'}</span></div>
    <div className="settings-layout">
      <aside className="settings-menu" aria-label="Profile sections"><div className="settings-menu-item active"><ShieldCheck size={16} />{pharmacy ? 'Business details' : 'Personal information'}</div></aside>
      <form className="dashboard-panel profile-form" onSubmit={handleSave}>
        <div className="form-section-title">
          {photoUrl ? <img className="profile-large-avatar avatar-preview" src={photoUrl} alt={`${displayName} profile`} /> : <span className="profile-large-avatar">{initials}</span>}
          <div><h2>{displayName}</h2><p>{pharmacy ? 'Pharmacy partner account' : user.email}</p></div>
          <label className="button button-secondary photo-upload-button" aria-disabled={photoUploading}>
            <ImagePlus size={14} />{photoUploading ? 'Uploading...' : 'Change photo'}
            <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload profile photo" disabled={photoUploading} onChange={handlePhotoChange} />
          </label>
        </div>
        <div className="form-section-divider" />
        <div className="profile-fields-grid">
          <label className="profile-field"><span>{pharmacy ? 'Account holder' : 'Full name'}</span><input name="name" defaultValue={user.name ?? ''} required minLength="2" /></label>
          {pharmacy && <label className="profile-field"><span>Pharmacy name</span><input name="businessName" defaultValue={profile?.name ?? ''} required minLength="2" /></label>}
          <label className="profile-field"><span>Email address</span><input type="email" value={user.email ?? ''} readOnly /></label>
          <label className="profile-field"><span>Phone number</span><input name="phone" type="tel" defaultValue={user.phone ?? ''} required minLength="7" /></label>
          {pharmacy ? <>
            <label className="profile-field"><span>District</span><div className="profile-input-icon"><MapPin size={15} /><input name="district" defaultValue={profile?.district ?? ''} required minLength="2" /></div></label>
            <label className="profile-field"><span>Street address</span><input name="address" defaultValue={profile?.address ?? ''} required minLength="3" /></label>
            <label className="profile-field"><span>Opening hours</span><input name="openingHours" defaultValue={profile?.openingHours ?? ''} placeholder="Add your opening hours" /></label>
          </> : <label className="profile-field"><span>Neighbourhood</span><div className="profile-input-icon"><MapPin size={15} /><input name="area" defaultValue={user.area ?? ''} /></div></label>}
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-section-divider" />
        <div className="profile-form-bottom"><span><ShieldCheck size={15} />Changes are saved to your account.</span><button className="button button-primary" type="submit" disabled={saving}>{saved ? <><Check size={16} /> Saved</> : <><Save size={16} /> {saving ? 'Saving...' : 'Save changes'}</>}</button></div>
      </form>
    </div>
  </div>
}
