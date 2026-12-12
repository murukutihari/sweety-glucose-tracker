import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { expect, test, vi } from 'vitest'
import AuthProvider from '../src/context/AuthProvider.jsx'
import Login from '../src/pages/Login.jsx'
import api from '../src/services/api.js'

function renderLogin() {
  render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<h1>Dashboard</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

async function enterCredentials(user) {
  await user.type(screen.getByLabelText('Email address'), 'patient@example.com')
  await user.type(screen.getByLabelText('Password'), 'DemoPassword123!')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

test('shows validation errors for missing credentials without calling the API', async () => {
  const post = vi.spyOn(api, 'post')
  const user = renderLogin()
  expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')

  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument()
  expect(screen.getByText('Enter your password.')).toBeInTheDocument()
  expect(post).not.toHaveBeenCalled()
})

test('signs in, retrieves the profile with the Bearer token, and navigates to Dashboard', async () => {
  const expires = Math.floor(Date.now() / 1000) + 3600
  const token = `test.${btoa(JSON.stringify({ exp: expires }))}.signature`
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: { token } })
  const get = vi.spyOn(api, 'get').mockResolvedValue({ data: { user: { name: 'Synthetic Patient' } } })
  const user = renderLogin()

  await enterCredentials(user)
  expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
  expect(post).toHaveBeenCalledWith('/auth/login', { email: 'patient@example.com', password: 'DemoPassword123!' })
  expect(get).toHaveBeenCalledWith('/auth/me', { headers: { Authorization: `Bearer ${token}` } })
})

test('shows friendly feedback for invalid login credentials', async () => {
  vi.spyOn(api, 'post').mockRejectedValue({ response: { status: 401 } })
  const user = renderLogin()

  await enterCredentials(user)
  expect(await screen.findByRole('alert')).toHaveTextContent('The email or password you entered is incorrect.')
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
})
