const { api, createUser } = require('./support/api');
const { useTestDatabase } = require('./support/database');

const fixtureEmail = useTestDatabase();
const url = '/api/readings';
const reading = { reading_date: '2024-02-29', time_slot: 'After lunch', glucose_value: 110 };
let user;

beforeEach(async () => {
  user = await createUser(fixtureEmail());
});

function createReading(fields = reading) {
  return api.post(url).set('Authorization', user.authorization).send(fields);
}

function getReading(id) {
  return api.get(`${url}/${id}`).set('Authorization', user.authorization);
}

function updateReading(id, fields) {
  return api.put(`${url}/${id}`).set('Authorization', user.authorization).send(fields);
}

test('creates and retrieves a valid reading for the authenticated user', async () => {
  const { body } = await createReading({ ...reading, user_id: 0 }).expect(201);
  expect(body.reading).toEqual({ id: expect.any(Number), ...reading });
  await getReading(body.reading.id).expect(200, body);
});

test('rejects a missing glucose value', async () => {
  const { body } = await createReading({
    reading_date: reading.reading_date, time_slot: reading.time_slot,
  }).expect(400);
  expect(body.message).toBe('Please enter a glucose value.');
});

test.each([39, 601, 100.5])('rejects invalid glucose value %s', async glucose_value => {
  const { body } = await createReading({ ...reading, glucose_value }).expect(400);
  expect(body.message).toBe('Value must be between 40 and 600 mg/dl.');
});

test.each([40, 600])('accepts glucose boundary value %s', async glucose_value => {
  const { body } = await createReading({ ...reading, glucose_value }).expect(201);
  expect(body.reading.glucose_value).toBe(glucose_value);
});

test('rejects a duplicate time slot on the same date', async () => {
  await createReading().expect(201);
  const { body } = await createReading().expect(409);
  expect(body.message).toBe('You already have an After lunch reading for this date.');
});

test('concurrent requests cannot create two readings in the same slot', async () => {
  const responses = await Promise.all([createReading(), createReading()]);
  expect(responses.map(response => response.status).sort()).toEqual([201, 409]);
  const { body } = await api.get(url).set('Authorization', user.authorization)
    .expect(200).expect('Cache-Control', 'no-store');
  expect(body.pagination.totalRecords).toBe(1);
});

test('reports the daily limit when all four slots are occupied', async () => {
  const slots = ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner'];
  for (const time_slot of slots) {
    await createReading({ ...reading, time_slot }).expect(201);
  }
  const { body } = await createReading().expect(409);
  expect(body.message).toBe('You can add only 4 readings per day.');

  const list = await api.get(url).set('Authorization', user.authorization).expect(200);
  expect(list.body.readings.map(row => row.time_slot)).toEqual(slots);
});

test('rejects a date in the future', async () => {
  const { body } = await createReading({ ...reading, reading_date: '9999-12-31' }).expect(400);
  expect(body.message).toBe('Date cannot be in the future.');
});

test('rejects an invalid calendar date', async () => {
  const { body } = await createReading({ ...reading, reading_date: '2023-02-29' }).expect(400);
  expect(body.message).toBe('Please enter a valid date in YYYY-MM-DD format.');
});

test('updates an existing reading and persists the new fields', async () => {
  const { body: { reading: original } } = await createReading().expect(201);
  const changes = { reading_date: '2024-02-28', time_slot: 'After dinner', glucose_value: 115 };
  const expected = { reading: { id: original.id, ...changes } };
  await updateReading(original.id, changes).expect(200, expected);
  await getReading(original.id).expect(200, expected);
});

test('deletes an existing reading', async () => {
  const { body: { reading: original } } = await createReading().expect(201);
  await api.delete(`${url}/${original.id}`).set('Authorization', user.authorization).expect(204);
  await getReading(original.id).expect(404);
});

test('allows updating a reading without changing its existing slot', async () => {
  const { body: { reading: original } } = await createReading().expect(201);
  const changes = { ...reading, glucose_value: 125 };
  await updateReading(original.id, changes).expect(200, { reading: { id: original.id, ...changes } });
});

test('hides another account’s readings from listing, viewing, updating and deleting', async () => {
  const { body: { reading: original } } = await createReading().expect(201);
  const outsider = await createUser(fixtureEmail());
  const item = `${url}/${original.id}`;
  await api.get(url).set('Authorization', outsider.authorization).expect(200, {
    readings: [],
    pagination: { page: 1, pageSize: 20, totalRecords: 0, totalPages: 0 },
  });
  await api.get(item).set('Authorization', outsider.authorization).expect(404);
  await api.put(item).set('Authorization', outsider.authorization).send(reading).expect(404);
  await api.delete(item).set('Authorization', outsider.authorization).expect(404);
  await getReading(original.id).expect(200, { reading: original });
});
