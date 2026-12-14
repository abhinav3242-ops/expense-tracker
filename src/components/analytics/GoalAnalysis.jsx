import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { inr, percent } from '../../utils/currency.js'
import { dateLabel, validDate } from '../../utils/dates.js'
import ChartTooltip from '../charts/ChartTooltip.jsx'

const formatDate = date => dateLabel(date, { day: 'numeric', month: 'short', year: 'numeric' })
const tick = { fill: 'var(--muted)', fontSize: 11 }

function GoalRow({ row: { goal, saved, remaining, progress, status } }) {
  const tone = status === 'Overdue' ? 'over' : status === 'Completed' ? 'complete' : ''
  const label = remaining && percent(progress) === '100.0%' ? '>99.9%' : percent(progress)
  return <li className={`goal-result ${tone}`}>
    <div className="plan-line">
      <strong>{goal.name}</strong><span className={`plan-badge ${tone}`}>{status}</span>
    </div>
    <div className="plan-line">
      <span>{inr(saved)} saved of {inr(goal.targetAmount)}</span><b>{label}</b>
    </div>
    <progress aria-label={`${goal.name} progress`} aria-valuetext={`${label}, ${inr(saved)} saved of ${inr(goal.targetAmount)}, ${status}`} max={1} value={Math.min(progress, 1)} />
    <div className="plan-line plan-detail">
      <span>{inr(remaining)} remaining</span>
      {validDate(goal.targetDate) && <span>Target {formatDate(goal.targetDate)}</span>}
    </div>
    {!goal.contributions.length && <p className="plan-detail">No activity recorded yet.</p>}
  </li>
}

function GoalActivity({ months, range }) {
  const active = months.some(month => month.contributions || month.withdrawals)
  const rows = months.map(month => ({ ...month, label: dateLabel(`${month.key}-01`, { month: 'short', year: 'numeric' }) }))
  return <div className="goal-activity">
    <h3>Monthly goal activity</h3>
    <p className="plan-detail">{formatDate(range.from)} – {formatDate(range.to)}</p>
    {!active ? <p className="analytics-empty" role="status">No contributions or withdrawals in this period. Current progress includes all dates.</p> : <>
      <div className="legend"><span>Contributions</span><span>Withdrawals</span></div>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={rows} accessibilityLayer aria-label="Monthly goal contributions and withdrawals" margin={{ right: 12, bottom: 6 }}>
          <CartesianGrid vertical={false} stroke="var(--edge)" strokeDasharray="4 4" />
          <XAxis dataKey="label" tick={tick} tickLine={false} axisLine={false} tickMargin={9} minTickGap={12}
            tickFormatter={label => rows.length > 12 ? label : label.split(' ')[0]} />
          <YAxis tickFormatter={inr} tick={tick} tickLine={false} axisLine={false} width="auto" allowDecimals={false} />
          <Tooltip isAnimationActive={false} content={<ChartTooltip />} cursor={{ fill: 'var(--canvas)' }} />
          <Bar name="Contributions" dataKey="contributions" fill="var(--emerald-500)" maxBarSize={26} radius={[5,5,0,0]} isAnimationActive={false} />
          <Bar name="Withdrawals" dataKey="withdrawals" fill="var(--coral)" maxBarSize={26} radius={[5,5,0,0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
      <details className="chart-values">
        <summary>Monthly goal activity values</summary>
        <ul>{rows.map(row => <li key={row.key}><strong>{row.label}</strong> Contributions {inr(row.contributions)} · Withdrawals {inr(row.withdrawals)}</li>)}</ul>
      </details>
    </>}
  </div>
}

export default function GoalAnalysis({ report, range }) {
  return <section className="panel plan-card goal-analysis" aria-labelledby="goal-analysis-heading">
    <div className="plan-line">
      <h2 id="goal-analysis-heading">Savings goals</h2>
      <span className="plan-detail">{report.active} active · {report.completed} completed</span>
    </div>
    {report.invalidTargets > 0 && <p className="warning">Goals with invalid targets are excluded. Check their target amounts in Savings goals.</p>}
    {!report.rows.length ? <p className="analytics-empty">No goals to display. <a href="#goals">View savings goals</a></p> : <>
      <p className="plan-detail">Current progress includes all goal activity. Contributions and withdrawals leave ledger income and expenses unchanged.</p>
      <dl className="plan-stats">
        <div><dt>Total target</dt><dd>{inr(report.target)}</dd></div>
        <div><dt>Currently saved</dt><dd>{inr(report.saved)}</dd></div>
        <div><dt>Remaining on active goals</dt><dd>{inr(report.remaining)}</dd></div>
      </dl>
      <div className="goal-breakdown">
        <div><h3>Current progress</h3>
          <ul className="plan-list">{report.rows.map(row => <GoalRow key={row.goal.id} row={row} />)}</ul>
        </div>
        <GoalActivity months={report.months} range={range} />
      </div>
    </>}
  </section>
}
