import AccountDrawer from './AccountDrawer'

// Keep the legacy route component backed by the same real auth flow as the public drawer.
export default function AuthPage({ mode = 'login' }) {
  return <AccountDrawer mode={mode} />
}
