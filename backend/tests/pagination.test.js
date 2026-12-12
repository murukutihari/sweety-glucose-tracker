const pool = require('../src/config/db');
const { api, createUser } = require('./support/api');
const { useTestDatabase } = require('./support/database');

const fixtureEmail = useTestDatabase();

function list(user, query = {}) {
  return api.get('/api/readings').query(query).set('Authorization', user.authorization);
}

function seed(user, days) {
  return pool.query(
    `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
     SELECT $1, DATE '2024-01-01' + day, slot, 110
     FROM generate_series(0, $2::integer - 1) AS day
     CROSS JOIN unnest($3::text[]) AS slot`,
    [user.id, days, ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner']],
  );
}

test('defaults to page 1 and 20 rows, and moves to a deterministic second page', async () => {
  const user = await createUser(fixtureEmail());
  await seed(user, 6);
  const first = (await list(user).expect(200)).body;
  const second = (await list(user, { page: 2, limit: 20 }).expect(200)).body;
  expect(first.pagination).toEqual({ page: 1, pageSize: 20, totalRecords: 24, totalPages: 2 });
  expect(second.pagination).toEqual({ page: 2, pageSize: 20, totalRecords: 24, totalPages: 2 });
  expect(first.readings).toHaveLength(20);
  expect(second.readings).toHaveLength(4);
  expect(first.readings.slice(0, 4).map(row => [row.reading_date, row.time_slot])).toEqual([
    ['2024-01-06', 'Morning (fasting)'],
    ['2024-01-06', 'After breakfast'],
    ['2024-01-06', 'After lunch'],
    ['2024-01-06', 'After dinner'],
  ]);
  expect(second.readings.every(row => row.reading_date === '2024-01-01')).toBe(true);
  expect(new Set([...first.readings, ...second.readings].map(row => row.id)).size).toBe(24);
});

test('an out-of-range page is empty and still includes accurate user-scoped totals', async () => {
  const user = await createUser(fixtureEmail());
  const other = await createUser(fixtureEmail());
  await seed(user, 1);
  await seed(other, 2);
  await list(user, { page: 3, limit: 2, user_id: other.id }).expect(200, {
    readings: [],
    pagination: { page: 3, pageSize: 2, totalRecords: 4, totalPages: 2 },
  });
});

test('supports a selected day independently of the history page and matches the daily report', async () => {
  const user = await createUser(fixtureEmail());
  await seed(user, 6);
  const date = '2024-01-01';
  const { body } = await list(user, { start_date: date, end_date: date }).expect(200);
  expect(body.pagination.totalRecords).toBe(4);
  expect(body.readings.every(row => row.reading_date === date)).toBe(true);
  const daily = await api.get('/api/reports/daily').query({ date }).set('Authorization', user.authorization).expect(200);
  expect(daily.body.report.reading_count).toBe(4);
});

test('returns a complete month across pages and counts it independently in reports', async () => {
  const user = await createUser(fixtureEmail());
  const other = await createUser(fixtureEmail());
  await seed(user, 31);
  await seed(other, 31);
  const range = { start_date: '2024-01-01', end_date: '2024-01-31', limit: 100 };
  const first = (await list(user, range).expect(200)).body;
  const second = (await list(user, { ...range, page: 2 }).expect(200)).body;
  expect(first.pagination).toEqual({ page: 1, pageSize: 100, totalRecords: 124, totalPages: 2 });
  expect(first.readings).toHaveLength(100);
  expect(second.readings).toHaveLength(24);
  expect(new Set([...first.readings, ...second.readings].map(row => row.id)).size).toBe(124);
  const monthly = await api.get('/api/reports/mtd').query({ date: range.end_date })
    .set('Authorization', user.authorization).expect(200);
  expect(monthly.body.report.reading_count).toBe(124);
});

test('recalculates record and page totals after adding and deleting', async () => {
  const user = await createUser(fixtureEmail());
  await seed(user, 5);
  const item = await api.post('/api/readings').set('Authorization', user.authorization).send({
    reading_date: '2024-01-06', time_slot: 'After lunch', glucose_value: 114,
  }).expect(201);
  const { body } = await list(user).expect(200);
  expect(body.pagination).toMatchObject({ totalRecords: 21, totalPages: 2 });
  expect(body.readings[0]).toEqual(item.body.reading);

  await api.delete(`/api/readings/${item.body.reading.id}`).set('Authorization', user.authorization).expect(204);
  await list(user, { page: 2 }).expect(200, {
    readings: [], pagination: { page: 2, pageSize: 20, totalRecords: 20, totalPages: 1 },
  });
});

test.each([
  { page: '0' }, { page: '-1' }, { page: '1.5' }, { page: ['1', '2'] },
  { page: '9007199254740992' }, { page: '1\n' }, { limit: '0' }, { limit: 'abc' }, { limit: '101' },
  { start_date: '2024-01-01' }, { start_date: '2024-01-02', end_date: '2024-01-01' },
])('rejects invalid query %j', async query => {
  const user = await createUser(fixtureEmail());
  await list(user, query).expect(400);
});

test('rejects an unauthenticated pagination request', async () => {
  await api.get('/api/readings?page=2&limit=20').expect(401);
});
