const { validateDate } = require('./dateValidators');

const timeSlots = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

function validateReading(body) {
  const { reading_date, time_slot, glucose_value } = body ?? {};

  if (glucose_value == null || (typeof glucose_value === 'string' && !glucose_value.trim())) {
    return { error: 'Please enter a glucose value.' };
  }
  if (!Number.isInteger(glucose_value) || glucose_value < 40 || glucose_value > 600) {
    return { error: 'Value must be between 40 and 600 mg/dl.' };
  }
  const dateError = validateDate(reading_date);
  if (dateError) {
    return { error: dateError };
  }
  if (!timeSlots.includes(time_slot)) {
    return { error: 'Please select a valid time slot.' };
  }

  return { reading_date, time_slot, glucose_value };
}

module.exports = { timeSlots, validateReading };
