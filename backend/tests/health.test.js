const request = require('supertest');
const pool = require('../src/config/db');
const app = require('../src/app');

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(() => pool.end());

test('reports a healthy database after a successful query', async () => {
  const query = jest.spyOn(pool, 'query').mockResolvedValue({ rows: [{ '?column?': 1 }] });

  const response = await request(app).get('/api/health');

  expect(query).toHaveBeenCalledWith({ text: 'SELECT 1', query_timeout: 5000 });
  expect(response.status).toBe(200);
  expect(response.body).toEqual({ status: 'ok', database: 'connected' });
});

test('returns 503 without exposing database error details', async () => {
  jest.spyOn(pool, 'query').mockRejectedValue(new Error('Private connection details'));

  const response = await request(app).get('/api/health');

  expect(response.status).toBe(503);
  expect(response.body).toEqual({ status: 'error', message: 'Database unavailable' });
});
