import { Link, Navigate, useLocation } from 'react-router-dom'
import AuthForm from '../components/AuthForm.jsx'
import AuthLayout from '../components/AuthLayout.jsx'
import { useAuth } from '../hooks/useAuth.js'

export default function Login() {
  const { user, login, notice } = useAuth()
  const { state } = useLocation()

  if (user) return <Navigate to={state?.from || '/dashboard'} replace />

  return (
    <AuthLayout>
      <h1>Sign in</h1>
      <p className="muted auth-intro">Welcome back to Sweety.</p>
      {notice && <p className="form-note" role="status">{notice}</p>}
      {state?.registered && <p className="form-note" role="status">Account created. You can sign in now.</p>}
      <AuthForm onSubmit={login} />
      <p className="auth-switch">New to Sweety? <Link to="/register" state={{ from: state?.from }}>Create an account</Link></p>
    </AuthLayout>
  )
}
