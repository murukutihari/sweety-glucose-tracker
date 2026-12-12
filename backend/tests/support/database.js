const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const pool = require('../../src/config/db');

async function withTestDatabase(action) {
  const client = await pool.connect();
  try {
    const { rows: [{ database }] } = await client.query('SELECT current_database() AS database');
    if (database !== 'sweet_test_db') {
      throw new Error('Refusing test setup or cleanup outside sweet_test_db.');
    }
    return await action(client);
  } finally {
    client.release();
  }
}

function useTestDatabase() {
  const fixtureEmails = new Set();

  beforeAll(async () => {
    const schema = await fs.readFile(path.join(__dirname, '../../database/schema.sql'), 'utf8');
    await withTestDatabase(client => client.query(schema));
  });

  afterEach(async () => {
    if (fixtureEmails.size === 0) {
      return;
    }
    await withTestDatabase(client =>
      client.query('DELETE FROM users WHERE email = ANY($1::text[])', [[...fixtureEmails]]),
    );
    fixtureEmails.clear();
  });

  afterAll(() => pool.end());

  return function fixtureEmail() {
    const email = `sweety-test-${randomUUID()}@example.com`;
    fixtureEmails.add(email);
    return email;
  };
}

module.exports = { useTestDatabase };
