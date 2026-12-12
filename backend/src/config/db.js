const path = require('node:path');
const dotenv = require('dotenv');
const { Pool } = require('pg');

const isTest = process.env.NODE_ENV === 'test';
if (isTest) {
  if (process.env.TEST_DB_NAME !== 'sweet_test_db') {
    throw new Error('Test connections require TEST_DB_NAME=sweet_test_db.');
  }
} else {
  dotenv.config({ path: path.join(__dirname, '../../.env'), quiet: true });
}

const prefix = isTest ? 'TEST_' : '';

const pool = new Pool({
  host: process.env[`${prefix}DB_HOST`] || 'localhost',
  port: Number(process.env[`${prefix}DB_PORT`] || 5432),
  database: isTest ? process.env.TEST_DB_NAME : process.env.DB_NAME || 'sweet_db',
  user: process.env[`${prefix}DB_USER`] || 'postgres',
  // In tests, pass an explicit password to keep pg from falling back to PGPASSWORD.
  password: isTest ? () => process.env.TEST_DB_PASSWORD || '' : process.env.DB_PASSWORD,
  connectionTimeoutMillis: 5000,
});

pool.on('error', () => {
  console.error('An idle PostgreSQL connection failed.');
});

module.exports = pool;
