import { useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { categories, categoryNames } from '../data/categories.js'
import { dateLabel, monthOffset } from '../utils/dates.js'
import { inr, parseRupees } from '../utils/currency.js'
import { summarize } from '../utils/finance.js'
import { budgetReport, budgetStatus, copyBudgets, priorSpending } from '../utils/budgets.js'
import { changeRecord, stale } from '../utils/records.js'
import { CurrencyField, FormDialog, Planning, Progress, Stats } from '../components/shared/Planning.jsx'

export default function BudgetsView(props) {
  const { today, budgets, transactions, isSample, locked, saveChanges } = props
  const current = today.slice(0,7)
  const [selection, select] = useState('')
  const [dialog, open] = useState(null)
  const [notice, notify] = useState('')
  const month = selection || current
  const label = dateLabel(`${month}-01`, { month: 'long', year: 'numeric' })
  const summary = month === current ? props.data : summarize(transactions, 0, { periodKey: month, monthCount: 1 })
  const report = budgetReport(budgets, month, summary.categories)
  const previous = priorSpending(transactions, month, today)
  const original = dialog?.budget
  const removing = dialog?.remove
  const editable = !isSample && !locked
  const available = categoryNames.expense.filter(name => !report.rows.some(row => row.budget.category === name))
  function move(next) { select(next); notify('') }
  async function save(values) {
    const limit = parseRupees(values.amount ?? '')
    if (!removing && !limit) return { field: 'amount', reason: 'Enter a positive limit with up to two decimal places.' }
    const next = changeRecord(budgets, original, removing ? null : { month, category: dialog.category, limit })
    if (!next) return stale
    const result = await saveChanges({ budgets: next })
    if (result.ok) notify(`${dialog.category} budget ${removing ? 'deleted' : 'saved'}.`)
    return result
  }
  async function copy() {
    const next = copyBudgets(budgets, month)
    if (!next.copied || (await saveChanges({ budgets: next.budgets })).ok) {
      notify(next.copied || next.skipped ? `Copied ${next.copied}. Kept ${next.skipped} existing limits.` : 'No budgets last month.')
    }
  }
  return <Planning {...props} notice={notice} intro="Set category limits and see what’s left to spend."
    action={available.length > 0 && <button className="primary-button" onClick={() => open({ category: available[0] })}><Plus size={18}/>Add budget</button>}>
    <div className="plan-line">
      <div className="plan-actions"><button aria-label="Previous month" disabled={month === '0001-01'} onClick={() => move(monthOffset(month,-1))}><ChevronLeft /></button>
        <h2 aria-live="polite">{label}</h2><button aria-label="Next month" disabled={month === '9999-12'} onClick={() => move(monthOffset(month,1))}><ChevronRight /></button>
        {month !== current && <button onClick={() => move('')}>Current month</button>}</div>
      {editable && <button className="secondary-button" onClick={copy}>Copy previous month</button>}
    </div>
    {report.limit ? <>
      <Stats items={[[ 'Total budget', inr(report.limit)], ['Budgeted spend', inr(report.spent)], ['Remaining', inr(report.remaining)]]}/>
      <section className="panel plan-card"><div className="plan-line"><h2>Monthly utilization</h2><span>{report.over} over budget</span></div>
        <Progress label="Monthly utilization" value={report.spent} total={report.limit} tone={budgetStatus(report.spent, report.limit)[1]}/></section>
    </> : <p className="panel">No budgets for {label}. {editable && 'Add a category limit or copy last month’s budgets.'}</p>}
    <div className="plan-grid">{report.rows.map(({ budget, spent, remaining, status }) => {
      const { category, limit } = budget
      const { icon: Icon, color } = categories[category]
      const prior = previous.find(row => row.name === category)?.amount
      return <article className="panel plan-card" key={budget.id}>
        <div className="plan-line"><h2 className="plan-actions"><span className="category-icon" style={{ '--category': color }}><Icon size={18}/></span>{category}</h2><span className={`plan-badge ${status[1]}`}>{status[0]}</span></div>
        <p><strong className="plan-amount">{inr(spent)}</strong> of {inr(limit)}</p>
        <Progress label={category} value={spent} total={limit} tone={status[1]}/>
        <strong>{inr(Math.abs(remaining))} {remaining < 0 ? 'over budget' : 'left'}</strong>
        {month <= current && <p className="plan-detail">{prior ? `${inr(Math.abs(spent-prior))} ${spent >= prior ? 'more' : 'less'} than last month${month === current ? ' to date' : ''}` : 'No spending recorded for the previous period'}</p>}
        {editable && <div className="plan-actions"><button className="secondary-button" onClick={() => open({ budget, category })}>Edit</button><button className="remove" onClick={() => open({ budget, category, remove: true })}>Delete</button></div>}
      </article>
    })}</div>
    <section className="panel plan-list"><div className="plan-line"><h2>Unbudgeted spending</h2><strong>{inr(summary.current.expenses - report.spent)}</strong></div>
      {report.unbudgeted.map(([name, amount]) => <div className="plan-line" key={name}>{name}<strong>{inr(amount)}</strong></div>)}
      <div className="plan-line">Total monthly expenses<strong>{inr(summary.current.expenses)}</strong></div></section>
    {dialog && <FormDialog title={removing ? `Delete ${dialog.category} budget?` : original ? 'Edit budget' : 'Add budget'} danger={removing} submit={removing ? 'Delete budget' : 'Save budget'} onClose={() => open(null)} onSave={save}>
      <p>{label} {removing && '· Your transactions will be preserved.'}</p>
      {!removing && <><label className="form-field">Category<select name="category" disabled={!!original} value={dialog.category} onChange={e => open({ category: e.target.value })}>
        {(original ? [dialog.category] : available).map(name => <option key={name}>{name}</option>)}</select></label>
        <CurrencyField label="Spending limit" value={original?.limit}/>
        <p>Already spent {inr(summary.categories.find(row => row.name === dialog.category)?.amount ?? 0)}</p></>}
    </FormDialog>}
  </Planning>
}
