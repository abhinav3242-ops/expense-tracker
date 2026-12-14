import { ArrowDownLeft, ArrowUpRight, PiggyBank, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { inr, percent } from '../../utils/currency.js'

const metrics = [
  ['income', 'Total income', 'income', ArrowDownLeft],
  ['expenses', 'Total expenses', 'expense', ArrowUpRight],
  ['savings', 'Net savings', 'income', Wallet],
  ['rate', 'Savings rate', 'saving', PiggyBank],
]

function displayRate(value) {
  if (value && Math.abs(value) < .0005) return `${Number((value * 100).toPrecision(2))}%`
  return percent(value)
}

function Comparison({ field, change }) {
  if (change == null) return 'No comparison available'
  const rate = field === 'rate'
  const delta = rate ? change : change.delta
  if (delta === 0) return 'Unchanged'
  const Icon = delta > 0 ? TrendingUp : TrendingDown
  const improved = field === 'expenses' ? delta < 0 : delta > 0
  return <b className={improved ? 'change-good' : 'change-bad'}>
    <Icon size={15} aria-hidden="true" />
    <span>{delta > 0 && '+'}{rate ? displayRate(delta).replace('%', ' percentage points') : `${inr(delta)} (${displayRate(change.rate)})`}</span>
  </b>
}

export default function AnalyticsSummary({ report: { current, previous, changes } }) {
  return <section className="metrics" aria-label="Financial summary">
    {metrics.map(([field, title, tone, Icon]) => <article key={field} className={`panel metric ${tone}`}>
      <h2><span><Icon size={19} aria-hidden="true" /></span>{title}</h2>
      <strong className={current[field] < 0 ? 'negative' : undefined}>
        {field === 'rate' ? displayRate(current.rate) : inr(current[field])}
      </strong>
      {current[field] == null ? <p>Rate unavailable without income</p>
        : current.count > 0 && previous.count > 0 && <p><Comparison field={field} change={changes[field]} /></p>}
    </article>)}
  </section>
}
