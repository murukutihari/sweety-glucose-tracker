const { verifyToken } = require('../services/tokenService');

function authenticate(req, res, next) {
  const header = req.get('Authorization') || '';
  const match = /^Bearer +([^\s,]+)$/i.exec(header);
  const userId = match ? verifyToken(match[1]) : null;

  if (userId === null) {
    res.set('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ status: 'error', message: 'Valid bearer token required' });
  }

  req.userId = userId;
  return next();
}

module.exports = authenticate;
