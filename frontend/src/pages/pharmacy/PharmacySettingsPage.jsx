import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Bell, Mail, MessageSquareText, ShieldCheck } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useApp } from '../../context/AppContext'
import { pharmacyApi } from '../../services/pharmacyApi'
import PasswordChangeForm from '../../components/shared/PasswordChangeForm'

const preferences = [
  ['notifyReservationEmail', 'Reservation email alerts', 'Receive an email when a patient makes a reservation.', Mail],
  ['notifyReservationSms', 'Reservation text messages', 'Receive an SMS when a patient makes a reservation.', MessageSquareText],
  ['notifyLowStock', 'Low stock reminders', 'Track listings with 10 or fewer packs in stock.', Bell],
]

export default function PharmacySettingsPage() {
  const { user } = useAuth()
  const { announce } = useApp()
  const pharmacy = user?.pharmacy
  const [values, setValues] = useState(null)
  const [loading, setLoading] = useState(true)
  const [savingKey, setSavingKey] = useState('')
  const [error, setError] = useState('')

  const loadSettings = useCallback(async () => {
    setLoading(true)
    setError('')
    try { setValues((await pharmacyApi.settings()).settings) }
    catch (requestError) { setError(requestError.message) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { loadSettings() }, [loadSettings])

  const updatePreference = async (key) => {
    setSavingKey(key)
    setError('')
    try {
      const result = await pharmacyApi.updateSettings({ [key]: !values[key] })
      setValues(result.settings)
      announce('Notification preference saved.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSavingKey('')
    }
  }

  return <div className="dashboard-page">
    <div className="page-heading"><div><span className="eyebrow">Account preferences</span><h1>Pharmacy settings</h1><p>Manage notification preferences for your pharmacy account.</p></div><span className="profile-verified"><ShieldCheck size={16} />{pharmacy?.verified ? 'Verified' : 'Verification pending'}</span></div>
    <section className="dashboard-panel pharmacy-settings-card">
      <div className="panel-heading"><div><span className="eyebrow">Notifications</span><h2>{pharmacy?.name || user?.name}</h2></div></div>
      {error && <p className="form-error" role="alert"><AlertCircle size={15} />{error}<button className="text-link" onClick={loadSettings}>Retry</button></p>}
      {loading ? <div className="empty-inline"><p>Loading settings...</p></div> : preferences.map(([key, title, description, Icon]) => <div className="pharmacy-preference" key={key}><span className="preference-icon"><Icon size={17} /></span><span><strong>{title}</strong><small>{description}</small></span><button className={`switch-control${values[key] ? ' switch-on' : ''}`} role="switch" aria-checked={values[key]} aria-label={title} disabled={Boolean(savingKey)} onClick={() => updatePreference(key)}><i /></button></div>)}
    </section>
    <PasswordChangeForm />
  </div>
}
