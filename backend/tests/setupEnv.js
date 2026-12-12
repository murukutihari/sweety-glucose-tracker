const path = require('node:path');
const { randomBytes } = require('node:crypto');
const dotenv = require('dotenv');

process.env.NODE_ENV = 'test';
const { parsed } = dotenv.config({
  path: path.join(__dirname, '../.env.test'),
  processEnv: {},
  quiet: true,
});

for (const key of ['HOST', 'PORT', 'NAME', 'USER', 'PASSWORD']) {
  const name = `TEST_DB_${key}`;
  if (process.env[name] === undefined && parsed?.[name] !== undefined) {
    process.env[name] = parsed[name];
  }
}

process.env.TEST_DB_NAME ??= 'sweet_test_db';
process.env.JWT_SECRET = randomBytes(32).toString('hex');
