import { useState } from 'react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { inr } from '../../utils/currency.js'
import { dateLabel } from '../../utils/dates.js'
import ChartTooltip from '../charts/ChartTooltip.jsx'

const monthLabel = key => dateLabel(`${key}-01`, { month: 'long', year: 'numeric' })

function BudgetTooltip({ active, payload }) {
  const row = payload?.[0]?.payload
  if (!active || !row) return null
  return <ChartTooltip active label={row.budget.category} payload={[
    { name: 'Limit', value: row.budget.limit }, { name: 'Spent', value: row.spent },
    { name: 'Remaining', value: row.remaining },
  ]} />
}

function MonthlyBudget({ month }) {
  if (!month.rows.length) return <p className="analytics-empty">No budgets set for {monthLabel(month.key)}. <a href="#budgets">View budgets</a></p>
  return <>
    <dl className="plan-stats">
      <div><dt>Monthly limit</dt><dd>{inr(month.limit)}</dd></div>
      <div><dt>Spent in budgeted categories</dt><dd>{inr(month.spent)}</dd></div>
      <div><dt>Remaining across budgets</dt><dd className={month.remaining < 0 ? 'over' : undefined}>{inr(month.remaining)}</dd></div>
    </dl>
    <div className="budget-comparison">
      <div>
        <div className="legend"><span>Limit</span><span>Actual spending</span></div>
        <ResponsiveContainer width="100%" height={month.rows.length * 54}>
          <BarChart data={month.rows} layout="vertical" accessibilityLayer aria-label={`Budget limits and spending for ${monthLabel(month.key)}`}>
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="budget.category" width={78} tick={{ fill: 'var(--muted)', fontSize: 12 }} tickLine={false} axisLine={false} />
            <Tooltip isAnimationActive={false} content={<BudgetTooltip />} cursor={{ fill: 'var(--canvas)' }} />
            <Bar dataKey="budget.limit" name="Limit" fill="var(--muted)" radius={[0,4,4,0]} maxBarSize={13} isAnimationActive={false} />
            <Bar dataKey="spent" name="Spent" fill="var(--emerald-500)" radius={[0,4,4,0]} maxBarSize={13} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="budget-details plan-list" aria-label="Monthly spending by budget">
        {month.rows.map(({ budget, spent, remaining }) => <li className="plan-line" key={budget.category}>
          <div><strong>{budget.category}</strong>
            <p className="plan-detail">{inr(spent)} spent of {inr(budget.limit)}</p>
          </div>
          <span className={`plan-badge${remaining < 0 ? ' over' : ''}`}>
            {remaining < 0 ? `${inr(-remaining)} over budget` : remaining === 0 ? 'Limit reached'
              : `${inr(remaining)} ${spent ? 'left' : 'unused'}`}
          </span>
        </li>)}
      </ul>
    </div>
  </>
}

export default function BudgetAnalysis({ report: { months, categories, repeated, unbudgetedAmount } }) {
  const [selected, setSelected] = useState('')
  const month = months.find(row => row.key === selected) ?? months.findLast(row => row.rows.length) ?? months.at(-1)
  return <section className="panel plan-card budget-analysis" aria-labelledby="budget-heading">
    <div className="plan-line">
      <h2 id="budget-heading">Budget vs. actual spending</h2>
      <label className="form-field"><span className="sr-only">Budget month</span>
        <select name="budgetMonth" autoComplete="off" value={month.key} onChange={event => setSelected(event.target.value)}>
          {months.map(row => <option key={row.key} value={row.key}>{monthLabel(row.key)}</option>)}
        </select>
      </label>
    </div>
    <div className="plan-card">
      <span className="sr-only" role="status">{monthLabel(month.key)}. {month.rows.length ? `${inr(month.spent)} spent against ${inr(month.limit)} in limits.` : 'No budgets set.'}</span>
      {month.partial && <p className="plan-detail">Partial month. Spending covers only the selected dates. Limits apply to the full month.</p>}
      <MonthlyBudget month={month} />
      {(month.rows.length > 0 || month.unbudgetedAmount > 0) && <div className="budget-unplanned">
        <strong>Unbudgeted in {monthLabel(month.key)} · {inr(month.unbudgetedAmount)}</strong>
        {month.unbudgeted.map(([name, amount]) => <span key={name}>{name} {inr(amount)}</span>)}
      </div>}
    </div>
    {(categories.length > 0 || unbudgetedAmount > 0) && <div className="budget-history">
      <div><h3>Unbudgeted spending · selected range</h3>
        <strong>{inr(unbudgetedAmount)}</strong>
        <p>These expenses count toward total spending. They have no category limit in the month of purchase, so they’re excluded from budget utilization.</p>
      </div>
      {categories.length > 0 && <div><h3>Repeated overages · selected range</h3>
        {repeated.length ? repeated.map(row => <p key={row.name}><b>{row.name}</b> exceeded its limit in {row.over} of {row.months} budgeted months by {inr(row.overAmount)} in total.</p>)
          : <p>{categories.some(row => row.months >= 2) ? 'No category exceeded its limit more than once.'
            : 'A comparison needs at least two months with a budget for the same category.'}</p>}
      </div>}
    </div>}
  </section>
}
