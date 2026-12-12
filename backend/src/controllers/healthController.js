const pool = require('../config/db');

async function getHealth(req, res, next) {
  try {
    await pool.query({ text: 'SELECT 1', query_timeout: 5000 });
  } catch {
    return next(Object.assign(new Error('Database unavailable'), { status: 503 }));
  }

  return res.status(200).json({ status: 'ok', database: 'connected' });
}

module.exports = { getHealth };
