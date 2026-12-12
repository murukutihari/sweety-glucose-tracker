import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useReadings } from '../hooks/useReadings.js'
import { monthDayCount, monthlyTrend } from '../utils/monthlyTrend.js'
import { displayDate, todayInKolkata } from '../utils/readings.js'

const monthFormatter = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const tickFormatter = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })

function ReadingTooltip({ active, payload }) {
  const reading = payload?.[0]?.payload
  if (!active || reading?.value == null) return null

  return (
    <div className="trend-tooltip">
      <time dateTime={reading.date}>{displayDate(reading.date)}</time>
      <span>{reading.slot}</span>
      <strong>{reading.value} mg/dL</strong>
    </div>
  )
}

export default function MonthlyGlucoseChart({ token, month }) {
  const today = todayInKolkata()
  const monthEnd = `${month}-${monthDayCount(month)}`
  const { readings, loading, error, refresh } = useReadings(token, {
    startDate: `${month}-01`, endDate: monthEnd < today ? monthEnd : today,
  })
  const { points, days, count } = monthlyTrend(readings ?? [], month)
  const monthLabel = monthFormatter.format(new Date(`${month}-01T00:00:00Z`))
  const ticks = [1, 5, 10, 15, 20, 25, days]

  return (
    <section className="report-card monthly-trend" aria-labelledby="trend-heading">
      <h2 id="trend-heading">Monthly glucose trend</h2>
      <p className="report-period muted">{monthLabel}</p>
      {loading && <p className="report-loading muted" role="status">Loading chart…</p>}
      {error && (
        <div className="report-error">
          <p role="alert">{error}</p>
          <button className="button secondary" type="button" onClick={refresh}>Try again</button>
        </div>
      )}
      {!loading && !error && count === 0 && (
        <p className="report-empty">No glucose readings recorded this month.</p>
      )}
      {!loading && !error && count > 0 && (
        <div className="trend-plot">
          <p className="trend-unit muted">Glucose (mg/dL)</p>
          <div className="trend-canvas">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart accessibilityLayer data={points} margin={{ top: 8, right: 18, bottom: 4, left: 0 }}>
                <CartesianGrid stroke="#e2ebe6" vertical={false} />
                <XAxis dataKey="position" type="number" domain={[1, days + 0.75]} ticks={ticks}
                  tickFormatter={day => tickFormatter.format(new Date(`${month}-${String(day).padStart(2, '0')}T00:00:00Z`))}
                  tick={{ fontSize: 12, fill: '#536961' }} minTickGap={16} tickMargin={9} tickLine={false} />
                <YAxis width={38} allowDecimals={false} tick={{ fontSize: 12, fill: '#536961' }}
                  axisLine={false} tickLine={false} />
                <Tooltip content={<ReadingTooltip />} isAnimationActive={false} />
                <Line type="linear" dataKey="value" name="Glucose" stroke="#095e50" strokeWidth={2}
                  dot={{ r: 3, fill: '#095e50', stroke: '#fff', strokeWidth: 1 }} activeDot={{ r: 5 }}
                  connectNulls={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </section>
  )
}
