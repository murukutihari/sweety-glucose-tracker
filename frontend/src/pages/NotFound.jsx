import { Link } from 'react-router-dom'
import Brand from '../components/Brand.jsx'
import { useAuth } from '../hooks/useAuth.js'

export default function NotFound() {
  const { user } = useAuth()

  return (
    <main className="not-found">
      <Brand />
      <h1>Page not found</h1>
      <p className="muted">This page may have moved, or the address may be incorrect.</p>
      <Link className="button primary" to={user ? '/dashboard' : '/login'}>
        {user ? 'Back to dashboard' : 'Go to sign in'}
      </Link>
    </main>
  )
}
