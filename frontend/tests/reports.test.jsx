import { render, screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import ReportCard from '../src/components/ReportCard.jsx'
import api from '../src/services/api.js'

const date = '2024-10-15'

function mockReport(report) {
  return vi.spyOn(api, 'get').mockResolvedValue({ data: { report } })
}

test('an empty daily report shows a message, four unrecorded slots, and zero readings', async () => {
  const get = mockReport({
    start_date: date, end_date: date, highest: null, lowest: null, average: null, reading_count: 0, readings: [],
    message: 'No glucose readings found for this period.',
  })
  render(<ReportCard title="Daily Report" period="daily" date={date} token="test-token" />)
  expect(screen.getByRole('status')).toHaveTextContent('Loading report')
  expect(await screen.findByText('No glucose readings found for this period.')).toBeInTheDocument()

  const daily = within(screen.getByRole('region', { name: 'Daily Report' }))
  expect(daily.getAllByText('Not recorded')).toHaveLength(4)
  expect(daily.getAllByText('—')).toHaveLength(3)
  expect(daily.getByText('0')).toBeInTheDocument()
  expect(daily.queryByText(/mg\/dL/)).not.toBeInTheDocument()
  expect(get).toHaveBeenCalledWith('/reports/daily', expect.objectContaining({
    params: { date }, headers: { Authorization: 'Bearer test-token' },
  }))
})

test('shows the range, highest, lowest, average with exactly one decimal, and reading count', async () => {
  mockReport({
    start_date: '2024-10-01', end_date: date, highest: 145, lowest: 90, average: 120, reading_count: 6,
  })
  render(<ReportCard title="Month-to-Date Report" period="mtd" date={date} token="test-token" />)
  expect(await screen.findByText('1 October 2024')).toBeInTheDocument()
  expect(screen.getByText('15 October 2024')).toBeInTheDocument()

  const report = within(screen.getByRole('region', { name: 'Month-to-Date Report' }))
  for (const [label, value] of [['Highest', '145 mg/dL'], ['Lowest', '90 mg/dL'], ['Average', '120.0 mg/dL'], ['Readings', '6']]) {
    const metric = report.getByText(label, { selector: 'dt' })
    expect(metric.nextElementSibling).toHaveTextContent(value)
  }
})
