const pool = require('../config/db');
const { timeSlots, validateReading } = require('../validators/readingValidators');
const { validateReadingQuery } = require('../validators/readingQuery');

const readingColumns = "id, to_char(reading_date, 'YYYY-MM-DD') AS reading_date, time_slot, glucose_value";
const dailyLimit = timeSlots.length;

function sendError(res, status, message) {
  return res.status(status).json({ status: 'error', message });
}

function validateId(req, res, next) {
  const id = Number(req.params.id);
  if (!/^[1-9]\d*$/.test(req.params.id) || id > 2147483647) {
    return sendError(res, 400, 'Invalid reading ID.');
  }
  req.readingId = id;
  return next();
}

async function list(req, res) {
  const { page, limit, startDate, endDate, error } = validateReadingQuery(req.query);
  if (error) {
    return sendError(res, 400, error);
  }

  const offset = (BigInt(page - 1) * BigInt(limit)).toString();
  const params = [req.userId, timeSlots, limit, offset];
  const filters = startDate ? 'user_id = $1 AND reading_date BETWEEN $5::date AND $6::date' : 'user_id = $1';
  if (startDate) params.push(startDate, endDate);

  // Count and page share a statement snapshot, including when the page is empty.
  const { rows } = await pool.query(
    `SELECT totals.total, items.*
     FROM (SELECT COUNT(*) AS total FROM readings WHERE ${filters}) AS totals
     LEFT JOIN LATERAL (
       SELECT ${readingColumns} FROM readings WHERE ${filters}
       ORDER BY readings.reading_date DESC, array_position($2::text[], time_slot), id DESC
       LIMIT $3 OFFSET $4
     ) AS items ON true
     ORDER BY items.reading_date DESC, array_position($2::text[], items.time_slot), items.id DESC`,
    params,
  );
  const total = Number(rows[0].total);
  const readings = rows[0].id === null
    ? []
    : rows.map(({ total: _total, ...reading }) => reading);
  return res.json({
    readings,
    pagination: { page, pageSize: limit, totalRecords: total, totalPages: Math.ceil(total / limit) },
  });
}

async function get(req, res) {
  const { rows: [reading] } = await pool.query(
    `SELECT ${readingColumns} FROM readings WHERE user_id = $1 AND id = $2`,
    [req.userId, req.readingId],
  );
  if (!reading) {
    return sendError(res, 404, 'Reading not found.');
  }
  return res.json({ reading });
}

async function save(req, res) {
  const { reading_date, time_slot, glucose_value, error } = validateReading(req.body);
  if (error) {
    return sendError(res, 400, error);
  }

  const id = req.readingId;
  const values = [req.userId, reading_date, time_slot, glucose_value];
  const sql = id === undefined
    ? `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
       VALUES ($1, $2, $3, $4) RETURNING ${readingColumns}`
    : `UPDATE readings SET reading_date = $2, time_slot = $3, glucose_value = $4,
         updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $1 AND id = $5 RETURNING ${readingColumns}`;

  try {
    const { rows: [reading] } = await pool.query(sql, id === undefined ? values : [...values, id]);
    if (!reading) {
      return sendError(res, 404, 'Reading not found.');
    }
    return res.status(id === undefined ? 201 : 200).json({ reading });
  } catch (error) {
    if (error.code !== '23505' || error.constraint !== 'readings_user_date_slot_key') {
      throw error;
    }

    // The unique constraint arbitrates competing writes. Count the other readings
    // to distinguish a full day from an occupied slot on a partially filled day.
    const { rows: [{ count }] } = await pool.query(
      `SELECT count(*)::integer AS count FROM readings
       WHERE user_id = $1 AND reading_date = $2 AND id IS DISTINCT FROM $3::integer`,
      [req.userId, reading_date, id ?? null],
    );
    const article = time_slot.startsWith('After') ? 'an' : 'a';
    const message = count >= dailyLimit
      ? 'You can add only 4 readings per day.'
      : `You already have ${article} ${time_slot} reading for this date.`;
    return sendError(res, 409, message);
  }
}

async function remove(req, res) {
  const { rowCount } = await pool.query(
    'DELETE FROM readings WHERE user_id = $1 AND id = $2',
    [req.userId, req.readingId],
  );
  if (rowCount === 0) {
    return sendError(res, 404, 'Reading not found.');
  }
  return res.status(204).end();
}

module.exports = { validateId, list, get, save, remove };
