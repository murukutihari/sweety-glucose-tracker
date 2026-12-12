const bcrypt = require('bcrypt');
const pool = require('../src/config/db');
const { daysInMonth, formatDate, todayInKolkata } = require('../src/validators/dateValidators');
const { timeSlots } = require('../src/validators/readingValidators');

const demoName = 'Demo Patient';
const demoEmail = 'demo@sweety.example';
const demoPassword = 'Demo@12345';

function sampleDays() {
  const today = todayInKolkata();
  const [year, month, day] = today.split('-').map(Number);
  const previousYear = month === 1 ? year - 1 : year;
  const previousMonth = month === 1 ? 12 : month - 1;
  const previousLastDay = daysInMonth(previousYear, previousMonth);
  const days = [
    [today, [98, 134, 121, 142]],
    [formatDate(previousYear, previousMonth, 1), [91, 131, 116, 129]],
    [formatDate(previousYear, previousMonth, Math.floor(previousLastDay / 2)), [95, null, 125, null]],
    [formatDate(previousYear, previousMonth, previousLastDay), [null, 138, null, 146]],
  ];
  if (day > 1) days.push([formatDate(year, month, 1), [93, null, 123, null]]);
  if (day > 2) days.push([formatDate(year, month, day - 1), [96, 137, 126, 144]]);
  return days;
}

async function seedDemo() {
  if (process.env.NODE_ENV === 'production') {
    console.error('Demo seeding is available only outside production.');
    process.exitCode = 1;
    return;
  }

  const passwordHash = await bcrypt.hash(demoPassword, 12);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: [created] } = await client.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO NOTHING
       RETURNING id`,
      [demoName, demoEmail, passwordHash],
    );
    let userId = created?.id;
    if (!created) {
      const { rows: [existing] } = await client.query(
        'SELECT id, name, password_hash FROM users WHERE email = $1 FOR UPDATE',
        [demoEmail],
      );
      if (existing?.name !== demoName || !(await bcrypt.compare(demoPassword, existing.password_hash))) {
        await client.query('ROLLBACK');
        console.error('The demo email is already in use by an account with different details. Seeding cancelled.');
        process.exitCode = 1;
        return;
      }
      userId = existing.id;
    }

    let inserted = 0;
    for (const [date, values] of sampleDays()) {
      for (const [index, value] of values.entries()) {
        if (value === null) continue;
        const result = await client.query(
          `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (user_id, reading_date, time_slot) DO NOTHING`,
          [userId, date, timeSlots[index], value],
        );
        inserted += result.rowCount;
      }
    }
    await client.query('COMMIT');
    console.log(`Demo account ready. Inserted ${inserted} synthetic reading(s).`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

seedDemo()
  .catch(error => {
    const code = typeof error.code === 'string' && /^[A-Z0-9_]+$/.test(error.code) ? ` (${error.code})` : '';
    console.error(`Could not seed the demo database${code}. Run db:init first and check your database settings.`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
