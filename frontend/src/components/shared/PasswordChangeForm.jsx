import { useState } from 'react'
import { AlertCircle, Check, LockKeyhole, Save } from 'lucide-react'
import { authApi } from '../../services/authApi'
import { useApp } from '../../context/AppContext'

export default function PasswordChangeForm() {
  const { announce } = useApp()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const values = Object.fromEntries(new FormData(form).entries())
    setError('')
    setSaved(false)
    if (values.password !== values.confirmPassword) {
      setError('The new passwords do not match.')
      return
    }
    setSaving(true)
    try {
      await authApi.changePassword({ currentPassword: values.currentPassword, password: values.password })
      form.reset()
      setSaved(true)
      announce('Password changed successfully.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  return <section className="dashboard-panel password-change-panel"><div className="panel-heading"><div><span className="eyebrow">Account security</span><h2>Change password</h2></div><LockKeyhole size={18} /></div><form className="password-change-form" onSubmit={submit}>
    <label className="profile-field"><span>Current password</span><input name="currentPassword" type="password" autoComplete="current-password" required /></label>
    <label className="profile-field"><span>New password</span><input name="password" type="password" autoComplete="new-password" minLength="8" required /></label>
    <label className="profile-field"><span>Confirm new password</span><input name="confirmPassword" type="password" autoComplete="new-password" minLength="8" required /></label>
    {error && <p className="form-error" role="alert"><AlertCircle size={15} />{error}</p>}
    <div className="profile-form-bottom">{saved && <span><Check size={15} />Password updated.</span>}<button className="button button-primary" disabled={saving}><Save size={15} />{saving ? 'Saving...' : 'Update password'}</button></div>
  </form></section>
}
