import { useState } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import ReadingForm from '../src/components/ReadingForm.jsx'
import { AuthContext } from '../src/context/authContext.js'
import Dashboard from '../src/pages/Dashboard.jsx'
import api from '../src/services/api.js'
import { todayInKolkata } from '../src/utils/readings.js'

const readingDate = '2024-10-15'
const timeSlots = ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner']

function TestReadingForm({ onSave }) {
  const [date, setDate] = useState(readingDate)
  return <ReadingForm today={todayInKolkata()} selectedDate={date} onDateChange={setDate} onSave={onSave} />
}

function renderForm() {
  const onSave = vi.fn().mockResolvedValue('')
  render(<TestReadingForm onSave={onSave} />)
  return { onSave, user: userEvent.setup() }
}

async function fillReading(user, value = '') {
  await user.selectOptions(screen.getByLabelText('Time slot'), 'After lunch')
  if (value) await user.type(screen.getByLabelText(/glucose/i), value)
}

function submitButton() {
  return screen.getByRole('button', { name: 'Add Reading' })
}

function renderDashboard() {
  vi.spyOn(api, 'get').mockResolvedValue({ data: {
    readings: [], pagination: { page: 1, pageSize: 20, totalPages: 0, totalRecords: 0 },
  } })
  render(
    <AuthContext.Provider value={{ user: { name: 'Synthetic Patient' }, token: 'test-token' }}>
      <Dashboard />
    </AuthContext.Provider>,
  )
  return userEvent.setup()
}

test('renders the add form with labeled controls and an enabled submit button', () => {
  renderForm()
  expect(screen.getByRole('heading', { name: 'Add a reading' })).toBeInTheDocument()
  expect(screen.getByRole('combobox', { name: 'Time slot' })).toBeRequired()
  expect(screen.getByRole('spinbutton', { name: /glucose.*mg\/dl/i })).toBeRequired()
  expect(submitButton()).toBeEnabled()
})

test('exposes a date picker with the selected date', () => {
  renderForm()
  expect(screen.getByLabelText('Date')).toHaveAttribute('type', 'date')
  expect(screen.getByLabelText('Date')).toHaveAttribute('max', todayInKolkata())
  expect(screen.getByLabelText('Date')).toHaveValue(readingDate)
})

test('offers exactly the four supported time slots', () => {
  renderForm()
  const options = screen.getAllByRole('option').filter(option => !option.disabled)
  expect(options.map(option => option.textContent)).toEqual(timeSlots)
})

test('shows a required glucose error and blocks submission', async () => {
  const { onSave, user } = renderForm()
  await fillReading(user)
  await user.click(submitButton())
  expect(screen.getByRole('alert')).toHaveTextContent('Please enter a glucose value.')
  expect(screen.getByLabelText(/glucose/i)).toHaveFocus()
  expect(onSave).not.toHaveBeenCalled()
})

test.each(['39', '601', '125.5'])('rejects glucose value %s', async value => {
  const { onSave, user } = renderForm()
  await fillReading(user, value)
  await user.click(submitButton())
  expect(screen.getByRole('alert')).toHaveTextContent('Value must be between 40 and 600 mg/dl.')
  expect(onSave).not.toHaveBeenCalled()
})

test('rejects a future date', async () => {
  const { onSave, user } = renderForm()
  await fillReading(user, '110')
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2099-01-01' } })
  await user.click(submitButton())
  expect(screen.getByRole('alert')).toHaveTextContent('Date cannot be in the future.')
  expect(onSave).not.toHaveBeenCalled()
})

test('submits the date, slot, and numeric glucose value', async () => {
  const { onSave, user } = renderForm()
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2024-10-16' } })
  await fillReading(user, '110')
  await user.click(submitButton())
  expect(onSave).toHaveBeenCalledTimes(1)
  expect(onSave).toHaveBeenCalledWith({
    reading_date: '2024-10-16', time_slot: 'After lunch', glucose_value: 110,
  }, undefined)
})

test('displays the duplicate-slot response from the backend', async () => {
  const message = 'You already have an After lunch reading for this date.'
  const post = vi.spyOn(api, 'post').mockRejectedValue({ response: { status: 409, data: { message } } })
  const user = renderDashboard()
  await screen.findByText(/no readings yet/i)
  await fillReading(user, '110')
  await user.click(submitButton())
  expect(await screen.findByRole('alert')).toHaveTextContent(message)
  expect(post).toHaveBeenCalledWith('/readings', expect.objectContaining({ time_slot: 'After lunch' }),
    { headers: { Authorization: 'Bearer test-token' } })
})

test('disables submit while the save request is pending and prevents duplicate POSTs', async () => {
  let finish
  const post = vi.spyOn(api, 'post').mockReturnValue(new Promise(resolve => { finish = resolve }))
  const user = renderDashboard()
  await screen.findByText(/no readings yet/i)
  await fillReading(user, '110')
  await user.click(submitButton())

  const saving = screen.getByRole('button', { name: /saving/i })
  expect(saving).toBeDisabled()
  await user.click(saving)
  expect(post).toHaveBeenCalledTimes(1)

  await act(async () => finish({ data: {} }))
  expect(await screen.findByText('Reading added.')).toBeInTheDocument()
  expect(submitButton()).toBeEnabled()
})
