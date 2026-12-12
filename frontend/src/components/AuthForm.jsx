import { useState } from 'react'
import { authError } from '../utils/auth.js'

const fields = {
  name: { label: 'Full name', type: 'text', autoComplete: 'name', placeholder: 'Your name' },
  email: { label: 'Email address', type: 'email', autoComplete: 'email', placeholder: 'you@example.com' },
  password: { label: 'Password', type: 'password' },
}

export default function AuthForm({ registration = false, onSubmit }) {
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState(false)
  const names = registration ? ['name', 'email', 'password'] : ['email', 'password']

  async function submit(event) {
    event.preventDefault()
    if (pending) return

    const form = event.currentTarget
    const data = new FormData(form)
    const name = (data.get('name') ?? '').trim()
    const email = data.get('email').trim()
    const password = data.get('password')
    const nextErrors = {}

    if (registration && !name) nextErrors.name = 'Enter your name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) nextErrors.email = 'Enter a valid email address.'
    if (!password) nextErrors.password = 'Enter your password.'
    else if (registration && Array.from(password).length < 8) nextErrors.password = 'Use at least 8 characters.'
    else if (new TextEncoder().encode(password).length > 72) nextErrors.password = 'Use a password of at most 72 bytes.'

    setMessage('')
    setErrors(nextErrors)
    const firstInvalid = names.find(field => nextErrors[field])
    if (firstInvalid) {
      form.elements.namedItem(firstInvalid).focus()
      return
    }

    setPending(true)
    try {
      await onSubmit(registration ? { name, email, password } : { email, password })
    } catch (error) {
      setMessage(authError(error))
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="auth-form" noValidate onSubmit={submit} aria-busy={pending}>
      {message && <p className="form-alert" role="alert">{message}</p>}
      {names.map(name => {
        const field = fields[name]
        return (
          <div className="form-field" key={name}>
            <label htmlFor={name}>{field.label}</label>
            <input
              autoComplete={name === 'password' ? (registration ? 'new-password' : 'current-password') : field.autoComplete}
              aria-describedby={errors[name] ? `${name}-error` : undefined}
              aria-invalid={Boolean(errors[name])}
              disabled={pending}
              id={name}
              name={name}
              placeholder={field.placeholder}
              required
              type={field.type}
            />
            {errors[name] && <p className="field-error" id={`${name}-error`} role="alert">{errors[name]}</p>}
          </div>
        )
      })}
      <button type="submit" className="button primary auth-submit" disabled={pending}>
        {pending && <span className="spinner" aria-hidden="true" />}
        {registration
          ? (pending ? 'Creating account…' : 'Create account')
          : (pending ? 'Signing in…' : 'Sign in')}
      </button>
      <span className="visually-hidden" role="status">{pending ? 'Request in progress' : ''}</span>
    </form>
  )
}
