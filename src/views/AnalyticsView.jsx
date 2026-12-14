import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { analyzeFinances, getRangeBounds } from '../utils/analytics.js'
import AnalyticsSummary from '../components/analytics/AnalyticsSummary.jsx'
import CategoryAnalysis from '../components/analytics/CategoryAnalysis.jsx'
import BudgetAnalysis from '../components/analytics/BudgetAnalysis.jsx'
import GoalAnalysis from '../components/analytics/GoalAnalysis.jsx'
import FinancialInsights from '../components/analytics/FinancialInsights.jsx'
import MonthlyCharts from '../components/analytics/MonthlyCharts.jsx'
import { dateLabel, validDate } from '../utils/dates.js'
import '../styles/analytics.css'

const periods = [
  ['3m', 'Last 3 months'], ['6m', 'Last 6 months'], ['12m', 'Last 12 months'],
  ['thisYear', 'This year'], ['previousYear', 'Previous year'], ['custom', 'Custom range'],
]

const formatDate = date => dateLabel(date, { day: 'numeric', month: 'short', year: 'numeric' })

function rangeError({ from, to }, today) {
  if (!validDate(from) || !validDate(to)) return 'Enter both dates to see the selected period.'
  if (from > today || to > today) return `Choose dates on or before ${formatDate(today)}.`
  if (from > to) return 'Choose an end date on or after the start date.'
}

export default function AnalyticsView({ today, transactions, openingBalance, budgets, savingsGoals, isSample }) {
  const [period, setPeriod] = useState('6m')
  const [dates, setDates] = useState(() => getRangeBounds(today))
  const custom = period === 'custom'
  const error = custom && rangeError(dates, today)
  const report = error ? null : analyzeFinances({ transactions, openingBalance, budgets, savingsGoals }, today, custom ? dates : period)
  const range = report?.range
  const count = report?.current.count

  return <div className="planning analytics-view">
    <p>Choose a date range to review your income and spending.</p>
    <section className={`panel plan-card analytics-toolbar${custom ? ' custom' : ''}`} aria-labelledby="period-heading">
      <div className="analytics-controls">
        <label className="form-field">Date range
          <select name="period" autoComplete="off" value={period} onChange={event => setPeriod(event.target.value)}>
            {periods.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        {custom && ['from', 'to'].map(field => <label key={field} className="form-field">
          {field === 'from' ? 'Start date' : 'End date'}
          <input type="date" name={field} required autoComplete="off" max={today}
            min={field === 'to' && dates.from <= today ? dates.from : undefined}
            value={dates[field]} onChange={event => setDates({ ...dates, [field]: event.target.value })}
            aria-invalid={!validDate(dates[field]) || dates[field] > today || (field === 'to' && dates.to < dates.from)}
            aria-describedby={error ? 'range-error' : undefined} />
        </label>)}
      </div>
      <div className="analytics-period" role="status" aria-atomic="true">
        <CalendarDays size={22} aria-hidden="true" />
        <div>
          <h2 id="period-heading">{range ? `${formatDate(range.from)} – ${formatDate(range.to)}` : 'Custom range'}</h2>
          {error ? <p id="range-error" className="field-error">{error}</p>
            : !transactions.length ? <p>No transactions yet. <a href="#transactions">Add your first transaction</a> to get started.</p>
            : !count ? <p>No transactions in this period. Try another date range.</p>
            : <p>{count} {isSample && 'sample '}{count === 1 ? 'transaction' : 'transactions'} in this period</p>}
        </div>
      </div>
    </section>
    {report && <>
      {count > 0 && <p className="plan-detail">
        {report.previous.count ? `Compared with ${formatDate(report.previousRange.from)} – ${formatDate(report.previousRange.to)}`
          : 'No records in the previous period. Comparisons are unavailable.'}
      </p>}
      <AnalyticsSummary report={report} />
      <FinancialInsights insights={report.insights} isSample={isSample} />
      {count > 0 && <MonthlyCharts months={report.months} />}
      <CategoryAnalysis report={report} />
      <BudgetAnalysis key={`${range.from}/${range.to}`} report={report.budgets} />
      <GoalAnalysis report={report.goals} range={range} />
    </>}
    {isSample && <p className="plan-detail">Sample records cover January to June 2026. Start tracking to use your own transactions.</p>}
  </div>
}
