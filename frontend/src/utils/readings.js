export const timeSlots = ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner']

const todayFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
})
const displayFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC', dateStyle: 'long',
})

export function todayInKolkata(now = new Date()) {
  const parts = Object.fromEntries(todayFormatter.formatToParts(now).map(({ type, value }) => [type, value]))
  return `${parts.year}-${parts.month}-${parts.day}`
}

export function displayDate(date) {
  const parsed = new Date(`${date}T00:00:00Z`)
  return Number.isNaN(parsed.getTime()) ? date : displayFormatter.format(parsed)
}

export function validateDate(value, today) {
  const date = new Date(`${value}T00:00:00Z`)
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value) || value.startsWith('0000-')
    || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return 'Please enter a valid date in YYYY-MM-DD format.'
  }
  return value > today ? 'Date cannot be in the future.' : ''
}

export function validateReading(fields, today) {
  const errors = {}
  const { reading_date, time_slot, glucose_value } = fields
  const dateError = validateDate(reading_date, today)
  if (dateError) errors.reading_date = dateError
  if (!timeSlots.includes(time_slot)) errors.time_slot = 'Please select a valid time slot.'
  if (!glucose_value.trim()) {
    errors.glucose_value = 'Please enter a glucose value.'
  } else if (!Number.isInteger(Number(glucose_value)) || Number(glucose_value) < 40 || Number(glucose_value) > 600) {
    errors.glucose_value = 'Value must be between 40 and 600 mg/dl.'
  }
  return errors
}
