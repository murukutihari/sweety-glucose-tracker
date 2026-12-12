import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import AuthForm from '../components/AuthForm.jsx'
import AuthLayout from '../components/AuthLayout.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { registerAccount } from '../services/api.js'

export default function Register() {
  const { user } = useAuth()
  const { state } = useLocation()
  const navigate = useNavigate()

  if (user) return <Navigate to="/dashboard" replace />

  async function register(details) {
    await registerAccount(details)
    navigate('/login', { replace: true, state: { registered: true, from: state?.from } })
  }

  return (
    <AuthLayout>
      <h1>Create an account</h1>
      <p className="muted auth-intro">Set up your personal Sweety account.</p>
      <AuthForm registration onSubmit={register} />
      <p className="auth-switch">Already have an account? <Link to="/login" state={{ from: state?.from }}>Sign in</Link></p>
    </AuthLayout>
  )
}
