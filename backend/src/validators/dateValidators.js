const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function formatDate(year, month, day) {
  return [String(year).padStart(4, '0'), String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
}

function daysInMonth(year, month) {
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  return [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
}

function todayInKolkata() {
  const parts = Object.fromEntries(
    dateFormatter.formatToParts(new Date()).map(({ type, value }) => [type, value]),
  );
  return formatDate(parts.year, parts.month, parts.day);
}

function validateDate(value) {
  const invalidDate = 'Please enter a valid date in YYYY-MM-DD format.';
  if (typeof value !== 'string' || value.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return invalidDate;
  }

  const [year, month, day] = value.split('-').map(Number);
  if (!(year > 0 && day >= 1 && day <= daysInMonth(year, month))) {
    return invalidDate;
  }

  if (value > todayInKolkata()) {
    return 'Date cannot be in the future.';
  }

  return null;
}

module.exports = { daysInMonth, formatDate, todayInKolkata, validateDate };
