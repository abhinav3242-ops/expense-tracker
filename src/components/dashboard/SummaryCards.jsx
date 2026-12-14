import { ArrowDownLeft, ArrowUpRight, PiggyBank, Wallet, TrendingDown, TrendingUp } from 'lucide-react'
import { inr, percent } from '../../utils/currency.js'

function Comparison({ value, previous, lowerIsBetter = false }) {
  if (!previous) return 'No comparison available'
  const change = (value - previous) / previous
  const Icon = change < 0 ? TrendingDown : TrendingUp
  const favourable = lowerIsBetter ? change <= 0 : change >= 0
  return <><b className={favourable ? 'change-good' : 'change-bad'}><Icon size={15} /><span className="sr-only">{change < 0 ? 'Down' : 'Up'} </span>{percent(Math.abs(change))}</b> vs last month</>
}

function SummaryCard({ tone, icon: Icon, title, value, children }) {
  return <article className={`panel metric ${tone}`}>
    <h2><span><Icon size={19} /></span>{title}</h2>
    <strong>{value}</strong>
    <p>{children}</p>
  </article>
}

export default function SummaryCards({ data }) {
  const previous = data.months.at(-2)
  return <section aria-label="Monthly summary" className="metrics">
    <SummaryCard tone="balance" icon={Wallet} title="Total balance" value={inr(data.balance)}>
      {data.savings >= 0 && '+'}{inr(data.savings)} this month
    </SummaryCard>
    <SummaryCard tone="income" icon={ArrowDownLeft} title="Income" value={inr(data.current.income)}>
      <Comparison value={data.current.income} previous={previous?.income} />
    </SummaryCard>
    <SummaryCard tone="expense" icon={ArrowUpRight} title="Expenses" value={inr(data.current.expenses)}>
      <Comparison value={data.current.expenses} previous={previous?.expenses} lowerIsBetter />
    </SummaryCard>
    <SummaryCard tone="saving" icon={PiggyBank} title="Savings rate" value={percent(data.rate)}>
      {inr(data.savings)} net savings
    </SummaryCard>
  </section>
}
