const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

function validateCredentials(body, isRegistration = false) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const password = body?.password;

  if (isRegistration && (!name || name.includes('\0'))) {
    return { error: 'A valid name is required' };
  }
  if (!email || email.includes('\0') || !emailPattern.test(email)) {
    return { error: 'A valid email address is required' };
  }
  if (typeof password !== 'string' || password.length === 0) {
    return { error: 'A password is required' };
  }
  if (isRegistration && Array.from(password).length < 8) {
    return { error: 'Password must be at least 8 characters' };
  }
  if (Buffer.byteLength(password, 'utf8') > 72) {
    return { error: 'Password must be at most 72 UTF-8 bytes' };
  }

  return { name, email, password };
}

module.exports = { validateCredentials };
