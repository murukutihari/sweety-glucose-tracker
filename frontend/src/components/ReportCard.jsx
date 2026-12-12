import { useEffect, useId, useState } from 'react'
import { getReport } from '../services/reports.js'
import ReportSummary from './ReportSummary.jsx'

export default function ReportCard({ title, period, date, token }) {
  const heading = useId()
  const [request, setRequest] = useState(0)
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const daily = period === 'daily'
  const loading = !report && !error

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const result = await getReport(token, period, date, controller.signal)
        if (!controller.signal.aborted) setReport(result)
      } catch (error) {
        if (controller.signal.aborted) return
        setError(error.response?.status === 400
          ? error.response.data?.message || 'The report date is invalid.'
          : 'Could not load this report. Please try again.')
      }
    }

    void load()
    return () => controller.abort()
  }, [token, period, date, request])

  function retry() {
    setError('')
    setRequest(value => value + 1)
  }

  return (
    <section className={daily ? 'report-card report-card-daily' : 'report-card'} aria-labelledby={heading}>
      <h2 id={heading}>{title}</h2>
      {loading && <p className="report-loading muted" role="status"><span className="spinner" aria-hidden="true" />Loading report…</p>}
      {error && (
        <div className="report-error">
          <p role="alert">{error}</p>
          <button type="button" className="button secondary" onClick={retry}>Try again</button>
        </div>
      )}
      {report && <ReportSummary report={report} daily={daily} />}
    </section>
  )
}
