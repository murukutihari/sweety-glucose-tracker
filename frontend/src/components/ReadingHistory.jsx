import { displayDate } from '../utils/readings.js'

export default function ReadingHistory({ readings, pagination, onPageChange, loading, busy, onEdit, onDelete }) {
  return (
    <section className="reading-panel history-panel" aria-labelledby="history-heading">
      <h2 id="history-heading">Reading history</h2>
      {loading && !readings && <p className="history-empty muted">Loading your readings…</p>}
      {readings?.length === 0 && (
        <p className="history-empty muted">{pagination.totalRecords === 0
          ? 'No readings yet. Add a reading to start your history.'
          : 'There are no readings on this page.'}</p>
      )}
      {readings?.length > 0 && (
        <>
          <div className="history-head history-row" aria-hidden="true">
            <span>Date</span><span>Time slot</span><span>Glucose</span><span>Actions</span>
          </div>
          <ul className="history-list" aria-label="Glucose readings">
            {readings.map(reading => {
              const date = displayDate(reading.reading_date)
              return (
                <li className="history-row" key={reading.id}>
                  <time dateTime={reading.reading_date}>{date}</time>
                  <span>{reading.time_slot}</span>
                  <span className="glucose-value">{reading.glucose_value} <small>mg/dL</small></span>
                  <div className="history-actions">
                    <button type="button" className="button secondary" disabled={busy}
                      aria-label={`Edit reading for ${reading.time_slot} on ${date}`}
                      onClick={() => onEdit(reading)}>Edit</button>
                    <button type="button" className="button secondary delete-button" disabled={busy}
                      aria-label={`Delete reading for ${reading.time_slot} on ${date}`}
                      onClick={() => onDelete(reading)}>Delete</button>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}
      {pagination && (
        <nav className="history-pagination" aria-label="Reading history pagination">
          <p className="muted" aria-live="polite">
            {pagination.totalPages ? `Page ${pagination.page} of ${pagination.totalPages}` : 'Page 1 · 0 pages'}
            {' · '}{pagination.totalRecords} {pagination.totalRecords === 1 ? 'reading' : 'readings'} total
          </p>
          <div className="history-actions">
            <button type="button" className="button secondary" disabled={busy || pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}>Previous</button>
            <button type="button" className="button secondary" disabled={busy || pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}>Next</button>
          </div>
        </nav>
      )}
    </section>
  )
}
