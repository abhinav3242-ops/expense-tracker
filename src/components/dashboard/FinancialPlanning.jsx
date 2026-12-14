import { Progress } from '../shared/Planning.jsx'
import { budgetReport, budgetStatus } from '../../utils/budgets.js'
import { goalReport } from '../../utils/savingsGoals.js'
import { upcoming } from '../../utils/recurring.js'
import { inr } from '../../utils/currency.js'
import { dateLabel } from '../../utils/dates.js'

export default function FinancialPlanning({ data, budgets, savingsGoals, recurringSchedules, today }) {
  const budget = budgetReport(budgets, today.slice(0,7), data.categories)
  const goals = goalReport(savingsGoals, today)
  const next = upcoming(recurringSchedules, today, undefined, 3).slice(0,3)
  if (!budget.limit && !goals.target && !next.length) return <section className="planning panel overview-plans">
    <h2>Financial planning</h2><div className="plan-line"><a href="#budgets">Set a monthly budget</a><a href="#recurring">Manage schedules</a><a href="#goals">Set a savings goal</a></div>
  </section>
  return <section className="planning overview-plans" aria-label="Financial planning">
    <div className="plan-grid">
      <article className="panel plan-card"><div className="plan-line"><h2>Monthly budget</h2><a href="#budgets">View budgets</a></div>
        {budget.limit ? <><strong>{inr(budget.spent)} of {inr(budget.limit)}</strong>
          <Progress label="Budget used" total={budget.limit} value={budget.spent} tone={budgetStatus(budget.spent,budget.limit)[1]}/>
          <p>{budget.over} over budget · {inr(data.current.expenses - budget.spent)} unbudgeted</p></> : <p>Set a spending limit for this month.</p>}
      </article>
      <article className="panel plan-card"><div className="plan-line"><h2>Savings goals</h2><a href="#goals">View goals</a></div>
        {goals.target ? <><strong>{inr(goals.saved)} saved · {inr(goals.remaining)} remaining</strong>
          <Progress label="Targets funded" total={goals.target} value={goals.target - goals.remaining} tone="goal-progress"/>
          <p>{goals.completed} of {savingsGoals.length} goals completed</p></> : <p>Create your first savings goal.</p>}
      </article>
    </div>
    <article className="panel plan-list"><div className="plan-line"><h2>Upcoming recurring transactions</h2><a href="#recurring">View schedules</a></div>
      {!next.length && <p>No upcoming payments or income.</p>}
      {next.map(({ row,date }) => <div className="plan-line" key={row.id + date}><span>{row.name} · {dateLabel(date,{ dateStyle:'medium' })}</span>
        <strong className={row.type === 'expense' ? 'amount-expense' : 'amount-income'}>{row.type === 'expense' ? '−' : '+'}{inr(row.amount)}</strong></div>)}
    </article>
  </section>
}
