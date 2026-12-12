const request = require('supertest');
const app = require('../../src/app');
const pool = require('../../src/config/db');
const { signToken } = require('../../src/services/tokenService');

const api = request(app);

async function createUser(email) {
  const { rows: [user] } = await pool.query(
    'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
    ['Synthetic Test User', email, 'unused-by-these-tests'],
  );
  return { id: user.id, authorization: `Bearer ${signToken(user.id)}` };
}

module.exports = { api, createUser };
