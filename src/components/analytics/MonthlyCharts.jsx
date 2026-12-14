import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { inr } from '../../utils/currency.js'
import { dateLabel } from '../../utils/dates.js'
import ChartTooltip from '../charts/ChartTooltip.jsx'

const tick = { fill: 'var(--muted)', fontSize: 11 }
const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 })
const axisAmount = value => Math.abs(value) < 100000 ? inr(value) : `₹${compact.format(value / 100)}`

function SavingsDot({ cx, cy, payload }) {
  const tone = payload.savings < 0 ? 'expense' : payload.savings > 0 ? 'income' : 'muted'
  return <circle cx={cx} cy={cy} r={4} fill={`var(--${tone})`} stroke="var(--surface)" strokeWidth={1.5} />
}

function MonthlyChart({ rows, savings = false }) {
  const Chart = savings ? LineChart : BarChart
  const title = savings ? 'Net savings trend' : 'Monthly income and expenses'
  return <section className="panel">
    <h2>{title}</h2>
    {savings ? <p className="legend">Income minus expenses each month</p>
      : <div className="legend"><span>Income</span><span>Expenses</span></div>}
    <div className="time-chart">
      <ResponsiveContainer width="100%" height="100%">
        <Chart data={rows} margin={{ top: 10, right: 16, left: 0, bottom: 4 }} accessibilityLayer aria-label={title}>
          <CartesianGrid vertical={false} stroke="var(--edge)" strokeDasharray="4 4" />
          <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={false} tickMargin={10} minTickGap={12}
            tickFormatter={label => rows.length > 12 ? label : label.split(' ')[0]} />
          <YAxis tickFormatter={axisAmount} tick={tick} tickLine={false} axisLine={false} width="auto" allowDecimals={false} />
          <Tooltip isAnimationActive={false} content={<ChartTooltip />} cursor={savings ? { stroke: 'var(--brand)' } : { fill: 'var(--canvas)' }} />
          {savings ? <>
            <ReferenceLine y={0} stroke="var(--muted)" ifOverflow="extendDomain" />
            <Line name="Net savings" dataKey="savings" stroke="var(--brand)" strokeWidth={2.5}
              dot={<SavingsDot />} isAnimationActive={false} />
          </> : <>
            <Bar name="Income" dataKey="income" fill="var(--emerald-500)" radius={[5,5,0,0]} maxBarSize={26} isAnimationActive={false} />
            <Bar name="Expenses" dataKey="expenses" fill="var(--coral)" radius={[5,5,0,0]} maxBarSize={26} isAnimationActive={false} />
          </>}
        </Chart>
      </ResponsiveContainer>
    </div>
    <details className="chart-values">
      <summary>{savings ? 'Monthly net savings values' : 'Monthly income and expense values'}</summary>
      <ul>{rows.map(row => <li key={row.key}><strong>{row.label}</strong> {savings
        ? `Net savings ${inr(row.savings)}` : `Income ${inr(row.income)} · Expenses ${inr(row.expenses)}`}</li>)}</ul>
    </details>
  </section>
}

export default function MonthlyCharts({ months }) {
  const rows = months.map(month => ({ ...month, label: dateLabel(`${month.key}-01`, { month: 'short', year: 'numeric' }) }))
  return <div className="analytics-charts">
    <MonthlyChart rows={rows} />
    <MonthlyChart rows={rows} savings />
  </div>
}
