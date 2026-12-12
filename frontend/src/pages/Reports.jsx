import { lazy, Suspense, useState } from 'react'
import ReportCard from '../components/ReportCard.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { todayInKolkata, validateDate } from '../utils/readings.js'
import '../styles/reports.css'

const periods = [
  { key: 'daily', title: 'Daily Report' },
  { key: 'mtd', title: 'Month-to-Date Report' },
  { key: 'monthly', title: 'Previous Monthly Report' },
]
const MonthlyGlucoseChart = lazy(() => import('../components/MonthlyGlucoseChart.jsx'))

export default function Reports() {
  const { token } = useAuth()
  const today = todayInKolkata()
  const [date, setDate] = useState(todayInKolkata)
  const error = date ? validateDate(date, today) : 'Select a date to view your reports.'

  return (
    <div className="reports-page">
      <header className="reports-header">
        <h1>Reports</h1>
        <div className="form-field report-date">
          <label htmlFor="report-date">Report date</label>
          <input type="date" id="report-date" value={date} max={today} min="0001-01-01"
            onChange={event => setDate(event.target.value)}
            aria-invalid={Boolean(error)} aria-describedby={error ? 'report-date-error' : undefined} />
          {error && <p id="report-date-error" className="field-error" role="alert">{error}</p>}
        </div>
      </header>
      {!error && (
        <>
          <div className="reports-grid" key={date}>
            {periods.map(period => (
              <ReportCard key={period.key} title={period.title} period={period.key} date={date} token={token} />
            ))}
          </div>
          <Suspense fallback={<p className="report-loading muted" role="status">Loading chart…</p>}>
            <MonthlyGlucoseChart month={date.slice(0, 7)} token={token} />
          </Suspense>
        </>
      )}
    </div>
  )
}
