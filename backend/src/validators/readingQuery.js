const { validateDate } = require('./dateValidators');

function positiveInteger(value, fallback) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^[1-9][0-9]*$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}

function validateReadingQuery(query) {
  const page = positiveInteger(query.page, 1);
  const limit = positiveInteger(query.limit, 20);
  if (!page) return { error: 'Page must be a positive integer.' };
  if (!limit || limit > 100) return { error: 'Limit must be a whole number from 1 to 100.' };

  const { start_date: startDate, end_date: endDate } = query;
  if (startDate !== undefined || endDate !== undefined) {
    const error = validateDate(startDate) || validateDate(endDate);
    if (error) return { error };
    if (startDate > endDate) return { error: 'Start date cannot be after end date.' };
  }
  return { page, limit, startDate, endDate };
}

module.exports = { validateReadingQuery };
