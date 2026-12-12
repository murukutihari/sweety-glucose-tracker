import { displayDate, timeSlots } from '../utils/readings.js'

function GlucoseValue({ value, average = false, empty = '—' }) {
  if (value == null) return <span className="report-unavailable">{empty}</span>

  return <>{average ? value.toFixed(1) : value} <small>mg/dL</small></>
}

export default function ReportSummary({ report, daily }) {
  const slots = new Map(report.readings?.map(reading => [reading.time_slot, reading.glucose_value]))

  return (
    <>
      <p className="report-period muted">
        <time dateTime={report.start_date}>{displayDate(report.start_date)}</time>
        {report.start_date !== report.end_date && (
          <> to <time dateTime={report.end_date}>{displayDate(report.end_date)}</time></>
        )}
      </p>
      {report.reading_count === 0 && (
        <p className="report-empty">{report.message || 'No glucose readings found for this period.'}</p>
      )}
      <dl className="report-metrics">
        <div>
          <dt>Highest</dt>
          <dd><GlucoseValue value={report.highest} /></dd>
        </div>
        <div>
          <dt>Lowest</dt>
          <dd><GlucoseValue value={report.lowest} /></dd>
        </div>
        <div>
          <dt>Average</dt>
          <dd><GlucoseValue value={report.average} average /></dd>
        </div>
        <div>
          <dt>Readings</dt>
          <dd>{report.reading_count}</dd>
        </div>
      </dl>
      {daily && (
        <div className="report-details">
          <h3>Daily readings</h3>
          <dl className="report-slots">
            {timeSlots.map(slot => (
              <div key={slot}>
                <dt>{slot}</dt>
                <dd><GlucoseValue value={slots.get(slot)} empty="Not recorded" /></dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </>
  )
}
