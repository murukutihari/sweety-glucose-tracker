import { useRef, useState } from 'react'
import DailyProgress from '../components/DailyProgress.jsx'
import DeleteReadingDialog from '../components/DeleteReadingDialog.jsx'
import ReadingForm from '../components/ReadingForm.jsx'
import ReadingHistory from '../components/ReadingHistory.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useReadings } from '../hooks/useReadings.js'
import { deleteReading, readingError, saveReading } from '../services/readings.js'
import { displayDate, todayInKolkata, validateDate } from '../utils/readings.js'

export default function Dashboard() {
  const { user, token } = useAuth()
  const today = todayInKolkata()
  const [selectedDate, setSelectedDate] = useState(today)
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [success, setSuccess] = useState('')
  const [pending, setPending] = useState('')
  const committing = useRef(false)
  const { readings, pagination, error, loading, refresh } = useReadings(token, { page })
  const progress = useReadings(token, {
    startDate: selectedDate, endDate: selectedDate, enabled: !validateDate(selectedDate, today),
  })

  async function commit(action, message, progressText) {
    if (committing.current) return 'A request is already in progress.'
    committing.current = true
    setPending(progressText)
    setSuccess('')
    try {
      await action()
      setSuccess(message)
      refresh()
      progress.refresh()
      return ''
    } catch (error) {
      return readingError(error, 'Could not complete the request. Try again.')
    } finally {
      committing.current = false
      setPending('')
    }
  }

  function save(fields, id) {
    return commit(async () => {
      await saveReading(token, fields, id)
      setEditing(null)
      setSelectedDate(fields.reading_date)
      if (id === undefined) setPage(1)
    }, id === undefined ? 'Reading added.' : 'Reading updated.', 'Saving reading…')
  }

  function requestDelete(reading) {
    setDeleteError('')
    setDeleting(reading)
  }

  async function confirmDelete() {
    const failure = await commit(async () => {
      await deleteReading(token, deleting.id)
      if (page > 1 && readings?.length === 1) setPage(page - 1)
      if (editing?.id === deleting.id) setEditing(null)
      setDeleting(null)
    }, 'Reading deleted.', 'Deleting reading…')
    if (failure) setDeleteError(failure)
  }

  return (
    <>
      <header className="dashboard-welcome">
        <h1>Welcome, {user.name}.</h1>
        <time dateTime={today}>Today, {displayDate(today)}</time>
      </header>

      <div className="dashboard-status" role="status">
        {pending && <p className="reading-loading"><span className="spinner" aria-hidden="true" />{pending}</p>}
        {!pending && success && <p className="form-note">{success}</p>}
        {!pending && loading && <p className="reading-loading"><span className="spinner" aria-hidden="true" />
          {readings ? 'Refreshing readings…' : 'Loading readings…'}</p>}
      </div>
      {error && (
        <div className="reading-load-error">
          <p role="alert">{error}{readings && ' Showing the last loaded readings.'}</p>
          <button className="button secondary" type="button" onClick={refresh}>Retry</button>
        </div>
      )}

      <div className="dashboard-grid">
        <ReadingForm key={editing?.id ?? 'add'} today={today} selectedDate={selectedDate} onDateChange={setSelectedDate}
          reading={editing} onSave={save} onCancel={() => setEditing(null)}
          busy={Boolean(pending) || loading} saving={Boolean(pending) && !deleting} />
        <DailyProgress date={selectedDate} readings={progress.readings} loading={progress.loading}
          error={progress.error} onRetry={progress.refresh} />
      </div>
      <ReadingHistory readings={readings} pagination={pagination} onPageChange={setPage}
        loading={loading} busy={Boolean(pending) || loading}
        onEdit={setEditing} onDelete={requestDelete} />
      {deleting && <DeleteReadingDialog reading={deleting} pending={Boolean(pending)} error={deleteError}
        onCancel={() => setDeleting(null)} onConfirm={confirmDelete} />}
    </>
  )
}
