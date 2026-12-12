import { useEffect, useId, useRef, useState } from 'react'
import { timeSlots, todayInKolkata, validateReading } from '../utils/readings.js'

export default function ReadingForm({ today, selectedDate, onDateChange, reading, busy, saving, onSave, onCancel }) {
  const heading = useId()
  const formRef = useRef(null)
  const [editDate, setEditDate] = useState(reading?.reading_date ?? '')
  const [slot, setSlot] = useState(reading?.time_slot ?? '')
  const [glucose, setGlucose] = useState(reading ? String(reading.glucose_value) : '')
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const editing = Boolean(reading)
  const date = editing ? editDate : selectedDate

  useEffect(() => {
    if (editing) formRef.current.elements.reading_date.focus()
  }, [editing])

  function change(field, setValue) {
    return event => {
      setValue(event.target.value)
      setErrors(previous => ({ ...previous, [field]: '' }))
      setServerError('')
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (busy) return

    const fields = { reading_date: date, time_slot: slot, glucose_value: glucose }
    const validation = validateReading(fields, todayInKolkata())
    setErrors(validation)
    setServerError('')
    const firstError = Object.keys(validation)[0]
    if (firstError) {
      formRef.current.elements[firstError].focus()
      return
    }

    const failure = await onSave({ ...fields, glucose_value: Number(glucose) }, reading?.id)
    if (failure) {
      setServerError(failure)
    } else if (!editing) {
      setSlot('')
      setGlucose('')
    }
  }

  function fieldProps(name) {
    return {
      id: `${heading}-${name}`,
      name,
      required: true,
      'aria-invalid': Boolean(errors[name]),
      'aria-describedby': errors[name] ? `${heading}-${name}-error` : undefined,
    }
  }

  function errorFor(name) {
    return errors[name] && <p className="field-error" id={`${heading}-${name}-error`} role="alert">{errors[name]}</p>
  }

  return (
    <section className="reading-panel" aria-labelledby={heading}>
      <h2 id={heading}>{editing ? 'Edit reading' : 'Add a reading'}</h2>
      <form ref={formRef} className="reading-form" noValidate onSubmit={submit} aria-busy={saving}>
        {serverError && <p className="form-alert" role="alert">{serverError}</p>}
        <fieldset disabled={busy}>
          <div className="form-field">
            <label htmlFor={`${heading}-reading_date`}>Date</label>
            <input {...fieldProps('reading_date')} max={today} type="date" value={date}
              onChange={change('reading_date', editing ? setEditDate : onDateChange)} />
            {errorFor('reading_date')}
          </div>
          <div className="form-field">
            <label htmlFor={`${heading}-time_slot`}>Time slot</label>
            <select {...fieldProps('time_slot')} value={slot} onChange={change('time_slot', setSlot)}>
              <option value="" disabled>Select a time slot</option>
              {timeSlots.map(value => <option key={value}>{value}</option>)}
            </select>
            {errorFor('time_slot')}
          </div>
          <div className="form-field">
            <label htmlFor={`${heading}-glucose_value`}>Glucose <span className="muted">(mg/dL)</span></label>
            <input {...fieldProps('glucose_value')} type="number" inputMode="numeric" min="40" max="600"
              step="1" value={glucose} onChange={change('glucose_value', setGlucose)} />
            {errorFor('glucose_value')}
          </div>
          <div className="reading-actions">
            <button className="button primary" type="submit">
              {saving && <span className="spinner" aria-hidden="true" />}
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add Reading'}
            </button>
            {editing && <button className="button secondary" type="button" onClick={onCancel}>Cancel</button>}
          </div>
        </fieldset>
      </form>
    </section>
  )
}
