const pool = require('../config/db');
const { daysInMonth, formatDate } = require('../validators/dateValidators');
const { timeSlots } = require('../validators/readingValidators');

function getDateRange(period, date) {
  if (period === 'daily') {
    return { start_date: date, end_date: date };
  }

  const [year, month] = date.split('-').map(Number);
  if (period === 'mtd') {
    return { start_date: formatDate(year, month, 1), end_date: date };
  }

  const previousYear = month === 1 ? year - 1 : year;
  const previousMonth = month === 1 ? 12 : month - 1;
  if (previousYear === 0) {
    return null;
  }

  return {
    start_date: formatDate(previousYear, previousMonth, 1),
    end_date: formatDate(previousYear, previousMonth, daysInMonth(previousYear, previousMonth)),
  };
}

async function generateReport(userId, period, range) {
  const params = [userId, range.start_date, range.end_date];
  let dailyReadings = '';

  if (period === 'daily') {
    params.push(timeSlots);
    // Build the daily details in the same query so they match the summary.
    dailyReadings = `, COALESCE(json_agg(
      json_build_object('time_slot', time_slot, 'glucose_value', glucose_value)
      ORDER BY array_position($4::text[], time_slot)
    ), '[]'::json) AS readings`;
  }

  const { rows: [summary] } = await pool.query(
    `SELECT MAX(glucose_value) AS highest,
            MIN(glucose_value) AS lowest,
            ROUND(AVG(glucose_value), 1) AS average,
            COUNT(*) AS reading_count
            ${dailyReadings}
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2::date AND $3::date`,
    params,
  );

  const report = {
    ...range,
    ...summary,
    average: summary.average === null ? null : Number(summary.average),
    reading_count: Number(summary.reading_count),
  };
  if (report.reading_count === 0) {
    report.message = 'No glucose readings found for this period.';
  }

  return report;
}

module.exports = { getDateRange, generateReport };
