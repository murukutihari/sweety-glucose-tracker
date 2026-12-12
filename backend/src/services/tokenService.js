const jwt = require('jsonwebtoken');

function getSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret?.trim() || secret === 'replace_with_a_random_secret') {
    throw new Error('JWT_SECRET is missing');
  }
  return secret;
}

function signToken(userId) {
  return jwt.sign({}, getSecret(), {
    algorithm: 'HS256',
    subject: String(userId),
    expiresIn: '1h',
  });
}

function verifyToken(token) {
  const secret = getSecret();
  try {
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    const subject = payload.sub;
    const userId = Number(subject);
    if (typeof subject === 'string' && /^[1-9]\d*$/.test(subject) && userId <= 2147483647) {
      return userId;
    }
  } catch (error) {
    if (!(error instanceof jwt.JsonWebTokenError)) {
      throw error;
    }
  }
  return null;
}

module.exports = { signToken, verifyToken };
