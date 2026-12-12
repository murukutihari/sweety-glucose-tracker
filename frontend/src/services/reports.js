import api, { authorized } from './api.js'

export async function getReport(token, period, date, signal) {
  const { data } = await api.get(`/reports/${period}`, {
    ...authorized(token),
    params: { date },
    signal,
  })
  return data.report
}
