import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Activity, ArrowUpRight, Bell, Building2, ChartNoAxesCombined, ChevronDown, ClipboardList, LayoutDashboard, LogOut, MapPin, Menu, Pill, Search, Settings, Users, X, UserRound, PackageOpen, History } from 'lucide-react'
import BrandMark from '../common/BrandMark'
import ToastViewport from '../common/ToastViewport'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'

const navigation = {
  patient: [
    { label: 'Overview', to: '/patient', icon: LayoutDashboard, end: true },
    { label: 'Find medicines', to: '/medicines', icon: Search },
    { label: 'Pharmacies', to: '/pharmacies', icon: MapPin },
    { label: 'My reservations', to: '/patient/reservations', icon: ClipboardList },
    { label: 'Reservation history', to: '/patient/history', icon: History },
    { label: 'Profile settings', to: '/patient/profile', icon: UserRound },
    { label: 'Notifications', to: '/patient/notifications', icon: Bell },
  ],
  pharmacy: [
    { label: 'Overview', to: '/pharmacy', icon: LayoutDashboard, end: true },
    { label: 'Medicine inventory', to: '/pharmacy/inventory', icon: PackageOpen },
    { label: 'Manage reservations', to: '/pharmacy/reservations', icon: ClipboardList },
    { label: 'Reservation history', to: '/pharmacy/history', icon: History },
  ],
  admin: [
    { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
    { label: 'Patients', to: '/admin/patients', icon: Users },
    { label: 'Pharmacies', to: '/admin/pharmacies', icon: Building2 },
    { label: 'Medicines', to: '/admin/medicines', icon: Pill },
    { label: 'Reservations', to: '/admin/reservations', icon: ClipboardList },
    { label: 'Reports & analytics', to: '/admin/reports', icon: ChartNoAxesCombined },
    { label: 'Settings', to: '/admin/settings', icon: Settings },
  ],
}

const roleMeta = {
  patient: { title: 'Patient space', crumb: 'My health', fallbackName: 'Patient account' },
  pharmacy: { title: 'Pharmacy workspace', crumb: 'Workspace', fallbackName: 'Pharmacy account' },
  admin: { title: 'Platform admin', crumb: 'Administration', fallbackName: 'Administrator' },
}

const routeLabels = {
  '/patient/profile': 'Profile settings',
  '/patient/notifications': 'Notifications',
  '/pharmacy/profile': 'Pharmacy profile',
  '/pharmacy/settings': 'Settings',
  '/admin/settings': 'Settings',
  '/admin/reports': 'Reports & analytics',
}

export default function DashboardLayout({ role }) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const profileMenuRef = useRef(null)
  const profileTriggerRef = useRef(null)
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { announce } = useApp()
  const { user, signOut: endSession } = useAuth()
  useEffect(() => {
    if (!profileMenuOpen) return undefined
    const closeOnOutsidePointer = (event) => {
      if (!profileMenuRef.current?.contains(event.target)) setProfileMenuOpen(false)
    }
    window.addEventListener('pointerdown', closeOnOutsidePointer)
    return () => window.removeEventListener('pointerdown', closeOnOutsidePointer)
  }, [profileMenuOpen])
  const displayName = (role === 'pharmacy' ? user?.pharmacy?.name : user?.name) || user?.name || roleMeta[role].fallbackName
  const meta = {
    ...roleMeta[role],
    name: displayName,
    crumb: role === 'pharmacy' ? user?.pharmacy?.name || roleMeta[role].crumb : roleMeta[role].crumb,
    initials: displayName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase(),
  }
  const section = navigation[role].find((item) => item.to === pathname)?.label ?? routeLabels[pathname] ?? meta.crumb
  const profilePath = role === 'patient' ? '/patient/profile' : role === 'pharmacy' ? '/pharmacy/profile' : '/admin'
  const settingsPath = role === 'pharmacy' ? '/pharmacy/settings' : role === 'admin' ? '/admin/settings' : '/patient/notifications'
  const settingsLabel = role === 'patient' ? 'Notifications' : 'Settings'
  const closeProfileMenu = () => setProfileMenuOpen(false)
  const signOut = async () => {
    closeProfileMenu()
    try {
      await endSession()
      announce('You have signed out.')
    } catch {
      announce('Your session could not be ended. Please try again.')
    }
    navigate('/')
  }
  return <div className="dashboard-shell">
    <aside className={`dashboard-sidebar${drawerOpen ? ' drawer-open' : ''}`}>
      <div className="sidebar-brand"><Link to="/"><BrandMark /></Link><button className="icon-button sidebar-close" onClick={() => setDrawerOpen(false)} aria-label="Close menu"><X /></button></div>
      <div className="workspace-switch"><span className={`workspace-avatar ${role}`}>{meta.initials}</span><span><strong>{meta.title}</strong><small>{meta.crumb}</small></span></div>
      <span className="sidebar-caption">WORKSPACE</span>
      <nav className="sidebar-nav" aria-label={`${role} navigation`}>
        {navigation[role].map(({ label, to, icon: Icon, end }) => <NavLink key={label} to={to} end={end} onClick={() => setDrawerOpen(false)} className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}><Icon size={18} /><span>{label}</span>{label === 'My reservations' && <span className="nav-count">2</span>}</NavLink>)}
      </nav>
      {role === 'patient' && <div className="sidebar-help"><span className="help-icon"><Activity size={17} /></span><strong>Need a little help?</strong><p>Our care team is ready to help you find what you need.</p><a href="mailto:hello@medfinder.rw">Contact support <ArrowUpRight size={13} /></a></div>}
      <div className="sidebar-bottom"><Link to="/" className="back-site">← Back to MedFinder</Link></div>
    </aside>
    {drawerOpen && <button className="sidebar-backdrop" aria-label="Close menu" onClick={() => setDrawerOpen(false)} />}
    <section className="dashboard-content">
      <header className="dashboard-topbar">
        <button className="icon-button dashboard-menu" onClick={() => setDrawerOpen(true)} aria-label="Open menu"><Menu /></button>
        <div className="breadcrumbs"><span>{meta.crumb}</span><span>/</span><strong>{section}</strong></div>
        <div className="topbar-tools"><label className="global-search" onClick={() => { if (window.innerWidth <= 700) window.location.href = '/medicines' }}><Search size={17} /><input aria-label="Search MedFinder" placeholder="Search anything..." onKeyDown={(event) => { if (event.key === 'Enter') window.location.href = `/medicines?q=${encodeURIComponent(event.currentTarget.value)}` }} /></label><button className="icon-button notification-button" aria-label="Notifications" onClick={() => navigate(role === 'patient' ? '/patient/notifications' : role === 'pharmacy' ? '/pharmacy/reservations' : '/admin/reservations')}><Bell size={19} /><i /></button><div className="topbar-divider" /><div className={`dashboard-profile-menu${profileMenuOpen ? ' is-open' : ''}`} ref={profileMenuRef} onMouseEnter={() => { if (window.matchMedia('(hover: hover)').matches) setProfileMenuOpen(true) }} onMouseLeave={() => { if (window.matchMedia('(hover: hover)').matches) closeProfileMenu() }} onFocus={() => setProfileMenuOpen(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) closeProfileMenu() }} onKeyDown={(event) => { if (event.key === 'Escape') { closeProfileMenu(); profileTriggerRef.current?.focus() } }}><button className="user-menu" ref={profileTriggerRef} type="button" aria-label="Open profile menu" aria-haspopup="menu" aria-expanded={profileMenuOpen} onClick={() => setProfileMenuOpen(true)}><span className={`user-avatar ${role}`}>{meta.initials}</span><span className="user-menu-text"><strong>{meta.name}</strong><small>{role === 'patient' ? 'Patient account' : role === 'pharmacy' ? 'Pharmacy account' : 'Administrator'}</small></span><ChevronDown size={15} /></button><div className="dashboard-profile-dropdown" role="menu" aria-label="Profile menu"><Link role="menuitem" to={profilePath} onClick={closeProfileMenu}><UserRound size={15} />{role === 'admin' ? 'Dashboard' : 'Profile'}</Link><Link role="menuitem" to={settingsPath} onClick={closeProfileMenu}><Settings size={15} />{settingsLabel}</Link><span className="dashboard-profile-divider" /><button role="menuitem" type="button" onClick={signOut}><LogOut size={15} />Log out</button></div></div></div>
      </header>
      <main className="dashboard-main"><Outlet /></main>
    </section>
    <ToastViewport />
  </div>
}
