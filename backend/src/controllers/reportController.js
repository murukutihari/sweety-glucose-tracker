const { validateDate } = require('../validators/dateValidators');
const { getDateRange, generateReport } = require('../services/reportService');

function reportHandler(period) {
  return async (req, res) => {
    const date = req.query.date;
    const error = validateDate(date);
    if (error) {
      return res.status(400).json({ status: 'error', message: error });
    }

    const range = getDateRange(period, date);
    if (!range) {
      return res.status(400).json({ status: 'error', message: 'Previous month is outside the supported date range.' });
    }

    const report = await generateReport(req.userId, period, range);
    return res.json({ report });
  };
}

module.exports = reportHandler;
