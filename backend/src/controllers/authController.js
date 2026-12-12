const bcrypt = require('bcrypt');
const pool = require('../config/db');
const { signToken } = require('../services/tokenService');
const { validateCredentials } = require('../validators/authValidators');

const passwordCost = 12;
// A fixed bcrypt hash keeps both failed login paths doing a password comparison.
const dummyHash = '$2b$12$SielSRpHgoBIAIk618.DLOHdZJqwfRszgYGFkqsUzKJRnou2XpnFW';

function sendError(res, status, message) {
  return res.status(status).json({ status: 'error', message });
}

async function register(req, res) {
  const { name, email, password, error } = validateCredentials(req.body, true);
  if (error) {
    return sendError(res, 400, error);
  }

  const passwordHash = await bcrypt.hash(password, passwordCost);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, name, email, created_at`,
    [name, email, passwordHash],
  );

  if (rows.length === 0) {
    return sendError(res, 409, 'Email address already registered');
  }
  return res.status(201).json({ user: rows[0] });
}

async function login(req, res) {
  const { email, password, error } = validateCredentials(req.body);
  if (error) {
    return sendError(res, 400, error);
  }

  const { rows: [account] } = await pool.query(
    'SELECT id, name, email, created_at, password_hash FROM users WHERE email = $1',
    [email],
  );
  const matches = await bcrypt.compare(password, account?.password_hash ?? dummyHash);
  if (!account || !matches) {
    return sendError(res, 401, 'Invalid email or password');
  }

  const { id, name, email: userEmail, created_at } = account;
  const token = signToken(id);
  return res.json({ token, user: { id, name, email: userEmail, created_at } });
}

async function me(req, res) {
  const { rows: [user] } = await pool.query(
    'SELECT id, name, email, created_at FROM users WHERE id = $1',
    [req.userId],
  );
  if (!user) {
    res.set('WWW-Authenticate', 'Bearer');
    return sendError(res, 401, 'Valid bearer token required');
  }
  return res.json({ user });
}

module.exports = { register, login, me };
