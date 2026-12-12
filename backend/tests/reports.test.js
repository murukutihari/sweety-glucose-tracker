const pool = require('../src/config/db');
const { api, createUser } = require('./support/api');
const { useTestDatabase } = require('./support/database');

const fixtureEmail = useTestDatabase();
const selectedDate = '2024-10-15';
let user;

beforeEach(async () => {
  user = await createUser(fixtureEmail());
});

function addReading(userId, date, slot, glucose) {
  return pool.query(
    'INSERT INTO readings (user_id, reading_date, time_slot, glucose_value) VALUES ($1, $2, $3, $4)',
    [userId, date, slot, glucose],
  );
}

async function getReport(period, date = selectedDate) {
  const { body } = await api.get(`/api/reports/${period}`).query({ date })
    .set('Authorization', user.authorization).expect(200).expect('Cache-Control', 'no-store');
  return body.report;
}

describe('aggregate calculations', () => {
  beforeEach(async () => {
    await addReading(user.id, selectedDate, 'After dinner', 131);
    await addReading(user.id, selectedDate, 'Morning (fasting)', 100);
    await addReading(user.id, '2024-10-01', 'After lunch', 80);
    await addReading(user.id, '2024-10-16', 'After lunch', 600);
  });

  test.each([
    ['highest', 131],
    ['lowest', 80],
    ['average', 103.7],
    ['reading_count', 3],
  ])('returns the correct month-to-date %s', async (metric, expected) => {
    const report = await getReport('mtd');
    expect(report[metric]).toBe(expected);
  });

  test('daily report uses only the selected date and returns readings in slot order', async () => {
    expect(await getReport('daily')).toEqual({
      start_date: selectedDate,
      end_date: selectedDate,
      highest: 131,
      lowest: 100,
      average: 115.5,
      reading_count: 2,
      readings: [
        { time_slot: 'Morning (fasting)', glucose_value: 100 },
        { time_slot: 'After dinner', glucose_value: 131 },
      ],
    });
  });
});

test('starts the month-to-date range on day one and ends on the selected date', async () => {
  const report = await getReport('mtd');
  expect(report).toMatchObject({ start_date: '2024-10-01', end_date: selectedDate });
});

test('includes the entire previous month and excludes the surrounding dates', async () => {
  await addReading(user.id, '2024-08-31', 'After lunch', 600);
  await addReading(user.id, '2024-09-01', 'After lunch', 90);
  await addReading(user.id, '2024-09-30', 'After lunch', 150);
  await addReading(user.id, '2024-10-01', 'After lunch', 600);

  expect(await getReport('monthly')).toEqual({
    start_date: '2024-09-01', end_date: '2024-09-30',
    highest: 150, lowest: 90, average: 120, reading_count: 2,
  });
});

test('a January selection rolls the monthly report back to December of the previous year', async () => {
  expect(await getReport('monthly', '2024-01-15')).toMatchObject({
    start_date: '2023-12-01', end_date: '2023-12-31',
  });
});

test.each([
  ['2023-03-01', '2023-02-01', '2023-02-28'],
  ['2024-03-01', '2024-02-01', '2024-02-29'],
])('calculates the correct February range for %s', async (date, start_date, end_date) => {
  await addReading(user.id, end_date, 'After lunch', 120);
  expect(await getReport('monthly', date)).toMatchObject({ start_date, end_date, reading_count: 1 });
});

test.each(['daily', 'mtd', 'monthly'])('returns null metrics for an empty %s report', async period => {
  const report = await getReport(period);
  expect(report).toMatchObject({
    highest: null, lowest: null, average: null, reading_count: 0,
    message: 'No glucose readings found for this period.',
  });
  if (period === 'daily') {
    expect(report.readings).toEqual([]);
  } else {
    expect(report).not.toHaveProperty('readings');
  }
});

test.each([
  ['daily', selectedDate],
  ['mtd', selectedDate],
  ['monthly', '2024-09-15'],
])('excludes another user’s readings from the %s report', async (period, fixtureDate) => {
  const other = await createUser(fixtureEmail());
  await addReading(user.id, fixtureDate, 'After lunch', 110);
  await addReading(other.id, fixtureDate, 'After lunch', 600);

  expect(await getReport(period)).toMatchObject({
    highest: 110, lowest: 110, average: 110, reading_count: 1,
  });
});

test('requires authentication for reports', async () => {
  await api.get('/api/reports/daily').query({ date: selectedDate }).expect(401);
});

test('rejects an invalid report date', async () => {
  await api.get('/api/reports/monthly').query({ date: '2023-02-29' })
    .set('Authorization', user.authorization).expect(400);
});
