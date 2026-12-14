import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { inr } from '../../utils/currency.js'
import ChartTooltip from './ChartTooltip.jsx'

const tick = { fill: 'var(--muted)', fontSize: 11 }
const axisAmount = value => value >= 100000 ? `₹${value / 100000}k` : inr(value)

function TimeChart({ rows, bars = false }) {
  const Chart = bars ? BarChart : LineChart
  if (!rows.length) return <p>No activity in this period</p>
  return <div className="time-chart">
    <div className="sr-only">
      {rows.map(row => <p key={row.label}>{row.label} {bars && `income ${inr(row.income)}`} expenses {inr(row.expenses)}</p>)}
    </div>
    <ResponsiveContainer width="100%" height="100%">
      <Chart data={rows} margin={{ top: 10, right: 14, left: 0, bottom: 2 }} aria-label={bars ? 'Monthly income and expenses' : 'Expenses by date'}>
        <CartesianGrid vertical={false} stroke="var(--edge)" strokeDasharray="4 4" />
        <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={false} tickMargin={10} minTickGap={10} />
        <YAxis tickFormatter={axisAmount} tick={tick} tickLine={false} axisLine={false} width={46} tickMargin={8} />
        <Tooltip isAnimationActive={false} content={<ChartTooltip />} cursor={bars ? { fill: 'var(--canvas)' } : { stroke: 'var(--brand)' }} />
        {bars ? <>
          <Bar name="Income" dataKey="income" fill="var(--emerald-500)" radius={[5,5,0,0]} maxBarSize={24} isAnimationActive={false} />
          <Bar name="Expenses" dataKey="expenses" fill="var(--coral)" radius={[5,5,0,0]} maxBarSize={24} isAnimationActive={false} />
        </> : <Line type="monotone" name="Expenses" dataKey="expenses" stroke="var(--brand)" strokeWidth={3} dot={{ r: 3, fill: 'white' }} isAnimationActive={false} />}
      </Chart>
    </ResponsiveContainer>
  </div>
}

export function MonthlyOverview({ months }) {
  return <section id="overview" tabIndex={-1} className="panel">
    <h2>Monthly overview</h2>
    <div className="legend"><span>Income</span><span>Expenses</span></div>
    <TimeChart rows={months} bars />
  </section>
}

export function SpendingTrends({ rows }) {
  return <section id="trends" tabIndex={-1} className="panel">
    <h2>Spending trends</h2>
    <p className="legend">Daily totals on days with spending</p>
    <TimeChart rows={rows} />
  </section>
}
