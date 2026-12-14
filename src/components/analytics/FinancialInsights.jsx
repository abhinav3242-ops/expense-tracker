import { ChartPie, CalendarDays, PiggyBank, Target, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { inr, percent } from '../../utils/currency.js'
import { dateLabel } from '../../utils/dates.js'

function describe({ type, name, amount, delta, rate, key, share, months, configured, count, total }) {
  const direction = delta > 0 ? 'rose' : 'fell'
  const trend = delta > 0 ? TrendingUp : TrendingDown
  switch (type) {
    case 'expenseChange':
    case 'categoryChange': {
      const subject = name ? `${name} spending` : 'Spending'
      const magnitude = Math.abs(rate)
      const change = magnitude < .0005 ? 'less than 0.05%' : percent(magnitude)
      return [trend, `${subject} ${direction} ${change}`, `${inr(Math.abs(delta))} ${delta > 0 ? 'more' : 'less'} than the previous period.`]
    }
    case 'savingsChange':
      return [trend, `Net savings ${direction}`, `${inr(Math.abs(delta))} ${delta > 0 ? 'higher' : 'lower'} than the previous period.`]
    case 'deficit':
      return [TrendingDown, 'Negative net savings', `Expenses exceeded recorded income by ${inr(amount)}.`]
    case 'highestCategory':
      return [ChartPie, 'Largest expense category', `${name} accounted for ${inr(amount)} (${percent(share)} of spending).`]
    case 'budgetOverage':
      return [Wallet, `${name} over budget`, months > 1
        ? `${inr(amount)} over in total across ${months} of ${configured} budgeted months.`
        : `${inr(amount)} above the monthly limit in one month.`]
    case 'completedGoals':
      return [Target, 'Current goal progress', `${count} of ${total} savings ${total === 1 ? 'goal' : 'goals'} complete across all dates.`]
    case 'goalActivity':
      return [PiggyBank, 'Goal activity', `${amount > 0 ? 'Contributions exceeded withdrawals' : 'Withdrawals exceeded contributions'} by ${inr(Math.abs(amount))}.`]
    case 'highestExpenseMonth':
    case 'highestSavingsMonth': {
      const month = dateLabel(`${key}-01`, { month: 'long', year: 'numeric' })
      return [CalendarDays, type === 'highestExpenseMonth' ? 'Highest monthly spending' : 'Highest monthly net savings',
        `${inr(amount)} in ${month} within the selected dates.`]
    }
  }
}

function InsightList({ items }) {
  return <ul className="insight-list">{items.map(item => {
    const [Icon, title, text] = describe(item)
    return <li key={`${item.type}-${item.name ?? ''}`}>
      <Icon size={19} aria-hidden="true" />
      <div><strong>{title}</strong><p className="plan-detail">{text}</p></div>
    </li>
  })}</ul>
}

export default function FinancialInsights({ insights, isSample }) {
  return <section className="panel plan-card financial-insights" aria-labelledby="insights-heading">
    <h2 id="insights-heading">Financial insights{isSample && ' · Sample data'}</h2>
    {insights.length ? <InsightList items={insights.slice(0, 4)} />
      : <p className="analytics-empty">There isn’t enough activity to highlight a pattern. Try a longer date range.</p>}
    {insights.length > 4 && <details>
      <summary>More insights ({insights.length - 4})</summary>
      <InsightList items={insights.slice(4)} />
    </details>}
  </section>
}
