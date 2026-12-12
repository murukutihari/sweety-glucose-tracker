const fs = require('node:fs/promises');
const path = require('node:path');
const pool = require('../src/config/db');

async function initializeDatabase() {
  try {
    const schema = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
    const client = await pool.connect();

    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock($1)', [50001]);
      await client.query(schema);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    console.log('Sweety database schema initialized.');
  } catch (error) {
    const code = typeof error.code === 'string' && /^[A-Z0-9_]+$/.test(error.code)
      ? ` (${error.code})`
      : '';
    console.error(`Could not initialize the Sweety database schema${code}.`);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

initializeDatabase();
