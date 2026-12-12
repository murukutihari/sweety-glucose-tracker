import api, { authorized } from './api.js'

export async function listReadings(token, signal, params) {
  const { data } = await api.get('/readings', { ...authorized(token), signal, params })
  return data
}

export async function listReadingRange(token, signal, startDate, endDate) {
  const params = { start_date: startDate, end_date: endDate, limit: 100 }
  const first = await listReadings(token, signal, params)
  const readings = [...first.readings]
  for (let page = 2; page <= first.pagination.totalPages; page += 1) {
    const next = await listReadings(token, signal, { ...params, page })
    readings.push(...next.readings)
  }
  return { readings }
}

export function saveReading(token, reading, id) {
  return id === undefined
    ? api.post('/readings', reading, authorized(token))
    : api.put(`/readings/${id}`, reading, authorized(token))
}

export function deleteReading(token, id) {
  return api.delete(`/readings/${id}`, authorized(token))
}

export function readingError(error, fallback) {
  const response = error.response
  if (!response) return 'Could not reach the server. Check your connection and try again.'
  if ([400, 404, 409].includes(response.status) && typeof response.data?.message === 'string') {
    return response.data.message
  }
  return fallback
}
