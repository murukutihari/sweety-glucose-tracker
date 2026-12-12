import { useEffect, useState } from 'react'
import { listReadingRange, listReadings, readingError } from '../services/readings.js'

export function useReadings(token, { page = 1, startDate, endDate, enabled = true } = {}) {
  const [data, setData] = useState(null)
  const [request, setRequest] = useState(null)
  const [revision, setRevision] = useState(0)
  const key = startDate ? `${startDate}/${endDate}` : String(page)

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()

    async function load() {
      try {
        const result = startDate
          ? await listReadingRange(token, controller.signal, startDate, endDate)
          : await listReadings(token, controller.signal, { page })
        if (!controller.signal.aborted) {
          setData({ key, token, ...result })
          setRequest({ key, token, revision, error: '' })
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setRequest({ key, token, revision, error: readingError(error, 'Could not load readings. Try again.') })
        }
      }
    }

    void load()
    return () => controller.abort()
  }, [token, revision, key, page, startDate, endDate, enabled])

  function refresh() {
    setRevision(value => value + 1)
  }

  const matches = entry => enabled && entry?.key === key && entry.token === token
  const current = matches(data) ? data : null
  const finished = matches(request) && request.revision === revision
  return {
    readings: current?.readings ?? null,
    pagination: !startDate && data?.token === token ? data.pagination : null,
    error: finished ? request.error : '',
    loading: enabled && !finished,
    refresh,
  }
}
