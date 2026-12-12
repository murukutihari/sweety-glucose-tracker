import { timeSlots } from './readings.js'

export function monthDayCount(month) {
  const lastDate = new Date(`${month}-01T00:00:00Z`)
  lastDate.setUTCMonth(lastDate.getUTCMonth() + 1, 0)
  return lastDate.getUTCDate()
}

export function monthlyTrend(readings, month) {
  const days = monthDayCount(month)
  const byDate = new Map()
  let count = 0

  for (const reading of readings) {
    if (!reading.reading_date.startsWith(`${month}-`)) continue
    const date = reading.reading_date
    if (!byDate.has(date)) byDate.set(date, new Map())
    byDate.get(date).set(reading.time_slot, reading.glucose_value)
    count += 1
  }

  const points = []
  for (let day = 1; day <= days; day += 1) {
    const date = `${month}-${String(day).padStart(2, '0')}`
    const dayReadings = byDate.get(date)
    if (!dayReadings) {
      points.push({ position: day, date, value: null })
      continue
    }

    // Order same-day slots on the axis without assigning clock times to readings.
    timeSlots.forEach((slot, index) => {
      if (dayReadings.has(slot)) {
        points.push({ position: day + index / timeSlots.length, date, slot, value: dayReadings.get(slot) })
      }
    })
  }

  return { points, days, count }
}
