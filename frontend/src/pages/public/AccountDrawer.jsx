import { useEffect, useRef, useState } from 'react'
import { Eye, EyeOff, X } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { authApi } from '../../services/authApi'

function GoogleMark() {
  return <svg className="google-mark" viewBox="0 0 48 48" role="img" aria-label="Google">
    <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11c-.5 2.5-1.9 4.6-4 6v5h6.4c3.8-3.5 6.2-8.6 6.2-14.7z" />
    <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.4-4.8l-6.4-5c-1.8 1.2-4.1 1.9-7 1.9-5.4 0-10-3.7-11.7-8.7h-6.6v5.2C9 39.5 16 44 24 44z" />
    <path fill="#FBBC05" d="M12.3 27.4c-.4-1.2-.7-2.4-.7-3.7s.2-2.5.7-3.7v-5.2H5.7C4.3 17.5 3.5 20.5 3.5 23.7s.8 6.2 2.2 8.9l6.6-5.2z" />
    <path fill="#EA4335" d="M24 11.3c3 0 5.6 1 7.7 3l5.8-5.8C34 5.2 29.5 3.5 24 3.5 16 3.5 9 8 5.7 14.8l6.6 5.2c1.7-5 6.3-8.7 11.7-8.7z" />
  </svg>
}

const headings = {
  login: 'I already have an account',
  patient: 'Create a personal account',
  pharmacy: 'Join as a pharmacy',
  forgot: 'Forgot your password?',
  reset: 'Choose a new password',
}

export default function AccountDrawer({ mode = 'login' }) {
  const [visible, setVisible] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [debugResetUrl, setDebugResetUrl] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const closeTimer = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()
  const { signIn, registerPatient, registerPharmacy } = useAuth()
  const isRegistration = mode === 'patient' || mode === 'pharmacy'

  const close = () => {
    if (closeTimer.current) return
    setVisible(false)
    closeTimer.current = window.setTimeout(() => navigate(location.state?.from || '/'), 280)
  }

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setVisible(true))
    return () => window.cancelAnimationFrame(frame)
  }, [])
  useEffect(() => () => window.clearTimeout(closeTimer.current), [])
  useEffect(() => {
    const onKeyDown = (event) => { if (event.key === 'Escape') close() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [location.state?.from])

  const finishAuthentication = (user) => {
    const from = location.state?.from
    const safeFrom = typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') && !/^\/(login|register|forgot-password|reset-password)(\/|$)/.test(from)
      ? from
      : '/'
    const destination = user.role === 'admin' ? '/admin' : user.role === 'pharmacy' ? '/pharmacy' : safeFrom
    setVisible(false)
    closeTimer.current = window.setTimeout(() => navigate(destination, { replace: true }), 280)
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    const formData = new FormData(event.currentTarget)
    const password = String(formData.get('password') || '')
    if ((mode === 'login' || isRegistration || mode === 'reset') && password.length < 8) {
      setError('Use at least 8 characters for your password.')
      return
    }
    if (mode === 'reset' && password !== formData.get('confirmPassword')) {
      setError('Those passwords do not match yet.')
      return
    }
    setIsSubmitting(true)
    try {
      if (mode === 'forgot') {
        const result = await authApi.forgotPassword(String(formData.get('email')).trim().toLowerCase())
        setDebugResetUrl(result.debugResetUrl || '')
        setSubmitted(true)
        return
      }
      if (mode === 'reset') {
        const token = new URLSearchParams(location.search).get('token') || String(formData.get('token') || '')
        if (!token) throw new Error('This reset link is missing its token. Request a new reset link.')
        await authApi.resetPassword({ token, password })
        setSubmitted(true)
        return
      }
      const email = String(formData.get('email')).trim().toLowerCase()
      let user
      if (mode === 'login') {
        user = await signIn({ email, password })
      } else if (mode === 'patient') {
        user = await registerPatient({
          name: String(formData.get('fullName')).trim(),
          email,
          password,
          phone: String(formData.get('phone')).trim(),
          area: String(formData.get('area') || '').trim(),
        })
      } else {
        user = await registerPharmacy({
          name: String(formData.get('fullName')).trim(),
          businessName: String(formData.get('pharmacyName')).trim(),
          email,
          password,
          phone: String(formData.get('phone')).trim(),
          district: String(formData.get('district')).trim(),
          address: String(formData.get('address')).trim(),
          openingHours: String(formData.get('openingHours') || '').trim(),
        })
      }
      finishAuthentication(user)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return <div className={'login-drawer-backdrop' + (visible ? ' is-visible' : '')} onMouseDown={(event) => event.target === event.currentTarget && close()}>
    <aside className="login-drawer" role="dialog" aria-modal="true" aria-labelledby="account-drawer-title">
      <div className="login-drawer-top"><button className="login-drawer-close" onClick={close} aria-label="Close"><X size={18} /></button></div>
      <section className="login-drawer-form-section">
        <h1 id="account-drawer-title">{submitted ? mode === 'forgot' ? 'Check your inbox' : 'Password updated' : headings[mode]}</h1>
        {submitted ? <div className="account-drawer-success">{mode === 'forgot' ? <><p>If the account exists, password reset instructions have been sent.</p>{debugResetUrl && <a className="drawer-submit-button drawer-link-button" href={debugResetUrl}>Continue with local reset link</a>}</> : <><p>Your password has been changed. Sign in with your new password.</p><Link className="drawer-submit-button drawer-link-button" to="/login">Back to sign in</Link></>}</div> : <>
          {mode === 'login' && <><button className="google-signin-button" type="button" disabled title="Google sign-in has not been connected yet."><GoogleMark /><span>Sign in with Google</span></button><div className="login-or-divider"><span>OR</span></div></>}
          <form className="drawer-signin-form" onSubmit={submit}>
            {isRegistration && <label className="drawer-field"><span>{mode === 'pharmacy' ? 'Contact person*' : 'Full name*'}</span><input name="fullName" type="text" autoComplete="name" required /></label>}
            {mode === 'pharmacy' && <label className="drawer-field"><span>Pharmacy name*</span><input name="pharmacyName" type="text" required /></label>}
            {isRegistration && <label className="drawer-field"><span>Phone number*</span><input name="phone" type="tel" autoComplete="tel" placeholder="+250 788 000 000" required /></label>}
            {mode === 'patient' && <label className="drawer-field"><span>Area or district</span><input name="area" type="text" autoComplete="address-level2" placeholder="Enter your area or district" /></label>}
            {mode === 'pharmacy' && <>
              <label className="drawer-field"><span>District*</span><input name="district" type="text" autoComplete="address-level2" required /></label>
              <label className="drawer-field"><span>Street address*</span><input name="address" type="text" autoComplete="street-address" required /></label>
              <label className="drawer-field"><span>Opening hours</span><input name="openingHours" type="text" placeholder="08:00 – 21:00" /></label>
            </>}
            {mode === 'login' ? <div className="drawer-field-meta"><label htmlFor="drawer-email">Login*</label><span>Mandatory fields*</span></div> : mode === 'patient' || mode === 'pharmacy' || mode === 'forgot' ? <label className="drawer-field"><span>Email address*</span><input id="drawer-email" name="email" type="email" autoComplete="email" required /></label> : <input type="hidden" name="token" value={new URLSearchParams(location.search).get('token') || ''} />}
            {mode === 'login' && <input id="drawer-email" name="email" type="email" autoComplete="username" required aria-label="Login" />}
            {(mode === 'login' || isRegistration || mode === 'reset') && <>
              <label className={mode === 'login' ? 'drawer-password-label' : 'drawer-field'} htmlFor="drawer-password">{mode === 'login' ? 'Password*' : <span>{mode === 'reset' ? 'New password*' : 'Password*'}</span>}</label>
              <div className={'drawer-password-input' + (mode !== 'login' ? ' drawer-password-field' : '')}><input id="drawer-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={8} /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={14} /> : <Eye size={14} />}</button></div>
            </>}
            {mode === 'reset' && <label className="drawer-field"><span>Confirm new password*</span><input name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} /></label>}
            {mode === 'login' && <Link className="drawer-forgot-link" to="/forgot-password">Forgot your password?</Link>}
            {isRegistration && <p className="drawer-terms">By continuing, you agree to our <Link to="/terms">Terms of service</Link> and <Link to="/privacy">Privacy policy</Link>.</p>}
            {error && <p className="drawer-form-error" role="alert">{error}</p>}
            <button className="drawer-submit-button" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Please wait…' : mode === 'login' ? 'Sign in' : mode === 'patient' ? 'Create patient account' : mode === 'pharmacy' ? 'Register pharmacy' : mode === 'forgot' ? 'Send reset link' : 'Reset password'}</button>
          </form>
        </>}
      </section>
      <section className="login-drawer-register"><h2>{mode === 'login' ? 'I don’t have an account' : mode === 'forgot' || mode === 'reset' ? 'Remembered your password?' : 'I already have an account'}</h2><p>{mode === 'login' ? 'Enjoy added benefits and a richer experience by creating a personal account.' : isRegistration ? 'Sign in to manage your medicine search and reservations.' : 'Return to your MedFinder account.'}</p>{mode === 'login' ? <Link className="drawer-create-account" to="/register/patient">Create a MedFinder account</Link> : <Link className="drawer-create-account" to="/login">Sign in</Link>}{mode === 'patient' && <Link className="drawer-secondary-link" to="/register/pharmacy">Registering as a pharmacy?</Link>}{mode === 'pharmacy' && <Link className="drawer-secondary-link" to="/register/patient">Looking for medicine?</Link>}</section>
    </aside>
  </div>
}
