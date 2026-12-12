import { displayDate, timeSlots } from '../utils/readings.js'

export default function DailyProgress({ date, readings, loading, error, onRetry }) {
  const completed = new Set(readings?.filter(row => row.reading_date === date).map(row => row.time_slot))

  return (
    <section className="reading-panel progress-panel" aria-labelledby="progress-heading">
      <h2 id="progress-heading">Daily progress</h2>
      {date ? <p className="muted">{displayDate(date)}</p> : <p className="muted">Select a date to see its progress.</p>}
      {loading && <p className="muted" role="status">Loading daily progress…</p>}
      {error && (
        <div className="reading-load-error">
          <p role="alert">Could not refresh daily progress.</p>
          <button className="button secondary" type="button" onClick={onRetry}>Retry progress</button>
        </div>
      )}
      {date && readings && (
        <>
          <p className="progress-total"><strong>{completed.size} of {timeSlots.length}</strong> readings recorded</p>
          <progress max={timeSlots.length} value={completed.size} aria-label="Reading slots recorded" />
          <ul className="slot-list">
            {timeSlots.map(slot => (
              <li key={slot}>
                <span>{slot}</span>
                <span className={completed.has(slot) ? 'slot-done' : 'slot-pending'}>
                  {completed.has(slot) ? 'Recorded' : 'Remaining'}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
