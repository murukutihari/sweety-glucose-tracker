import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'
import Brand from './Brand.jsx'

export default function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function signOut() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-layout">
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand-link" to="/dashboard"><Brand /></Link>
          <nav aria-label="Main navigation">
            <NavLink to="/dashboard">Dashboard</NavLink>
            <NavLink to="/reports">Reports</NavLink>
          </nav>
          <div className="header-account">
            <span className="header-name">{user.name}</span>
            <button className="button secondary" type="button" onClick={signOut}>Sign out</button>
          </div>
        </div>
      </header>
      <main className="workspace"><Outlet /></main>
    </div>
  )
}
