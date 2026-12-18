import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { ArrowUpRight, Heart, LogOut, Menu, UserRound, X } from 'lucide-react'
import BrandMark from '../common/BrandMark'
import ToastViewport from '../common/ToastViewport'
import { useApp } from '../../context/AppContext'
import HomePage from '../../pages/public/HomePage'
import AccountDrawer from '../../pages/public/AccountDrawer'
import { useAuth } from '../../context/AuthContext'

const accountRoutes = {
  '/login': 'login',
  '/register/patient': 'patient',
  '/register/pharmacy': 'pharmacy',
  '/forgot-password': 'forgot',
  '/reset-password': 'reset',
}

export default function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const { favorites } = useApp()
  const { user, signOut } = useAuth()
  const location = useLocation()
  const close = () => setMenuOpen(false)
  const dashboardPath = user ? `/${user.role}` : '/login'
  const handleSignOut = async () => {
    setProfileOpen(false)
    try { await signOut() } catch { /* Local user state is cleared even if the API is unavailable. */ }
  }
  const drawerMode = accountRoutes[location.pathname]
  return <div className="public-app">
    <header className="public-header">
      <div className="public-nav shell">
        <Link to="/" aria-label="MedFinder home" onClick={close}><BrandMark /></Link>
        <button className="icon-button mobile-menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}>{menuOpen ? <X /> : <Menu />}</button>
        <nav className={`public-links${menuOpen ? ' is-open' : ''}`} aria-label="Main navigation">
          <NavLink to="/" onClick={close}>Home</NavLink>
          <NavLink to="/medicines" onClick={close}>Find medicines</NavLink>
          <NavLink to="/pharmacies" onClick={close}>Pharmacies</NavLink>
          <a href="/#about" onClick={close}>About us</a>
          <div className="public-actions">
            <Link className="header-icon-link" to="/saved" onClick={close} aria-label="Saved medicines" title="Saved medicines"><Heart size={19} strokeWidth={1.7} />{favorites.length > 0 && <span className="header-icon-count">{favorites.length}</span>}</Link>
            <div className={`profile-menu-wrap${profileOpen ? ' is-open' : ''}`} onMouseEnter={() => setProfileOpen(true)} onMouseLeave={() => setProfileOpen(false)} onFocus={() => setProfileOpen(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setProfileOpen(false) }}>
              <button className="header-icon-link profile-menu-trigger" type="button" aria-label="Open account menu" aria-haspopup="menu" aria-expanded={profileOpen} title="Account menu" onClick={() => setProfileOpen((open) => !open)}><UserRound size={19} strokeWidth={1.7} /></button>
              <div className="profile-dropdown" role="menu" aria-label="Account links">
                <Link role="menuitem" to="/medicines" onClick={() => { setProfileOpen(false); close() }}>Find medicines</Link>
                <Link role="menuitem" to="/#how-it-works" onClick={() => { setProfileOpen(false); close() }}>How it works</Link>
                <Link role="menuitem" to="/register/pharmacy" onClick={() => { setProfileOpen(false); close() }}>Join as a pharmacy</Link>
                <a role="menuitem" href="mailto:partners@medfinder.rw" onClick={() => setProfileOpen(false)}>Partner support <ArrowUpRight size={13} /></a>
                <a role="menuitem" href="mailto:hello@medfinder.rw" onClick={() => setProfileOpen(false)}>Contact us <ArrowUpRight size={13} /></a>
                <span className="profile-dropdown-divider" />
                {user ? <>
                  <Link className="dropdown-signin" role="menuitem" to={dashboardPath} onClick={() => { setProfileOpen(false); close() }}>My account <ArrowUpRight size={14} /></Link>
                  <button className="dropdown-logout" role="menuitem" type="button" onClick={handleSignOut}><LogOut size={14} /> Sign out</button>
                </> : <Link className="dropdown-signin" role="menuitem" to="/login" state={{ from: `${location.pathname}${location.search}` }} onClick={() => { setProfileOpen(false); close() }}>Sign in <ArrowUpRight size={14} /></Link>}
              </div>
            </div>
          </div>
        </nav>
      </div>
    </header>
    <main>{drawerMode ? <HomePage /> : <Outlet />}{drawerMode && <AccountDrawer key={drawerMode} mode={drawerMode} />}</main>
    <footer className="site-footer">
      <div className="shell footer-main">
        <div className="footer-brand"><Link to="/"><BrandMark inverse /></Link><p>Better access to the medicine you need, wherever you are in Rwanda.</p><span className="footer-location">Made for care in Rwanda <span className="rwanda-flag" aria-label="Rwanda flag"><i /><i /><i /></span></span></div>
        <div className="footer-links"><h3>Explore</h3><Link to="/medicines">Find medicines</Link><Link to="/pharmacies">Pharmacies</Link><a href="/#how-it-works">How it works</a></div>
        <div className="footer-links"><h3>For partners</h3><Link to="/register/pharmacy">Join as a pharmacy</Link><a href="mailto:partners@medfinder.rw">Partner support</a><a href="mailto:hello@medfinder.rw">Contact us</a></div>
        <div className="footer-contact"><span className="eyebrow">Here to help</span><a href="mailto:hello@medfinder.rw">hello@medfinder.rw</a><span>Kigali, Rwanda</span></div>
      </div>
      <div className="shell footer-bottom"><span>© 2025 MedFinder Rwanda</span><span>Medicine information is provided by participating pharmacies.</span><Link to="/login">Privacy & terms</Link></div>
    </footer>
    <ToastViewport />
  </div>
}
