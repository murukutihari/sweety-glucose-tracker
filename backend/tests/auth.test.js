const bcrypt = require('bcrypt');
const pool = require('../src/config/db');
const { api, createUser } = require('./support/api');
const { useTestDatabase } = require('./support/database');

const fixtureEmail = useTestDatabase();
const password = 'SyntheticPassword123!';

function register(data) {
  return api.post('/api/auth/register').send(data);
}

function login(email, suppliedPassword = password) {
  return api.post('/api/auth/login').send({ email, password: suppliedPassword });
}

test('registers a user with trimmed name and normalized email', async () => {
  const email = fixtureEmail();
  const { body: { user } } = await register({
    name: '  Synthetic User  ', email: `  ${email.toUpperCase()}  `, password,
  }).expect(201);

  expect(user).toEqual({
    id: expect.any(Number),
    name: 'Synthetic User',
    email,
    created_at: expect.any(String),
  });
});

test('rejects a duplicate email regardless of case', async () => {
  const email = fixtureEmail();
  await createUser(email);
  const { body } = await register({ name: 'Duplicate', email: email.toUpperCase(), password }).expect(409);
  expect(body.message).toBe('Email address already registered');
});

test.each(['name', 'email', 'password'])('rejects missing registration field %s', async field => {
  const input = { name: 'Synthetic User', email: fixtureEmail(), password };
  delete input[field];
  await register(input).expect(400);
});

test('rejects an invalid email', async () => {
  const { body } = await register({ name: 'Synthetic User', email: 'invalid-address', password }).expect(400);
  expect(body.message).toBe('A valid email address is required');
});

test('stores a bcrypt hash and omits it from the registration response', async () => {
  const email = fixtureEmail();
  const { body: { user } } = await register({ name: 'Synthetic User', email, password }).expect(201);
  const { rows: [stored] } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [user.id]);

  expect(user).not.toHaveProperty('password_hash');
  expect(stored.password_hash).not.toBe(password);
  await expect(bcrypt.compare(password, stored.password_hash)).resolves.toBe(true);
});

test('logs in and retrieves the profile using the returned token', async () => {
  const email = fixtureEmail();
  const { body: { user } } = await register({ name: 'Synthetic User', email, password }).expect(201);
  const { body } = await login(email.toUpperCase()).expect(200).expect('Cache-Control', 'no-store');
  expect(body).toEqual({ user, token: expect.any(String) });

  await api.get('/api/auth/me').set('Authorization', `Bearer ${body.token}`)
    .expect(200, { user }).expect('Cache-Control', 'no-store');
});

test('rejects a wrong password with the same response as an unknown email', async () => {
  const email = fixtureEmail();
  await register({ name: 'Synthetic User', email, password }).expect(201);
  const wrongPassword = await login(email, 'IncorrectPassword').expect(401);
  const unknownUser = await login(fixtureEmail()).expect(401);
  expect(wrongPassword.body).toEqual({ status: 'error', message: 'Invalid email or password' });
  expect(unknownUser.body).toEqual(wrongPassword.body);
});

test('rejects a missing token', async () => {
  await api.get('/api/auth/me').expect(401);
});

test('rejects an invalid token', async () => {
  await api.get('/api/auth/me').set('Authorization', 'Bearer invalid-token').expect(401);
});
