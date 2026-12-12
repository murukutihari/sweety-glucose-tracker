function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const status = error.status;
  if (status === 503) {
    return res.status(503).json({ status: 'error', message: 'Database unavailable' });
  }

  if (status >= 400 && status < 500) {
    const message = status === 404 ? 'Route not found' : 'Invalid request';
    return res.status(status).json({ status: 'error', message });
  }

  console.error('An unexpected API error occurred.');
  return res.status(500).json({ status: 'error', message: 'Internal server error' });
}

module.exports = errorHandler;
