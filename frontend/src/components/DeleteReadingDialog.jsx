import { useEffect, useRef } from 'react'
import { displayDate } from '../utils/readings.js'

export default function DeleteReadingDialog({ reading, pending, error, onCancel, onConfirm }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog ref={dialogRef} className="reading-dialog" aria-labelledby="delete-heading" aria-describedby="delete-description"
      onCancel={event => { event.preventDefault(); if (!pending) onCancel() }}>
      <h2 id="delete-heading">Delete this reading?</h2>
      <p id="delete-description">{reading.time_slot} on {displayDate(reading.reading_date)} · {reading.glucose_value} mg/dL</p>
      {error && <p className="form-alert" role="alert">{error}</p>}
      <div className="reading-actions">
        <button type="button" className="button secondary" disabled={pending} onClick={onCancel}>Cancel</button>
        <button type="button" className="button danger" disabled={pending} onClick={onConfirm}>
          {pending ? 'Deleting…' : 'Delete reading'}
        </button>
      </div>
    </dialog>
  )
}
