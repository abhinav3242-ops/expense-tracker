import { useState } from 'react'
import { Plus } from 'lucide-react'
import { CurrencyField, FormDialog, Planning, Progress, Stats } from '../components/shared/Planning.jsx'
import { inr, parseRupees } from '../utils/currency.js'
import { dateLabel } from '../utils/dates.js'
import { changeRecord, stale } from '../utils/records.js'
import { goalReport, newGoal, savedAmount } from '../utils/savingsGoals.js'

const titles = { create: 'New goal', edit: 'Edit goal', remove: 'Delete goal', contribution: 'Add contribution',
  withdrawal: 'Withdraw', correct: 'Edit entry', erase: 'Delete entry' }

function GoalDialog({ dialog, today, onClose, save }) {
  const { action, goal, entry } = dialog
  const deleting = action === 'remove' || action === 'erase'
  const details = action === 'create' || action === 'edit'
  const title = titles[action]
  function submit(form) {
    if (action === 'remove') return save(null)
    if (details) {
      const name = form.name.trim()
      const target = parseRupees(form.amount)
      const initial = form.initial?.trim() ? parseRupees(form.initial) : 0
      if (!name) return { reason: 'Enter a goal name.', field: 'name' }
      if (!target || initial === null) return { reason: 'Enter positive amounts with up to two decimal places. Leave initial savings blank to start at ₹0.', field: !target ? 'amount' : 'initial' }
      return save(goal ? { name, targetAmount: target, targetDate: form.targetDate } : newGoal(name,target,form.targetDate,initial,today))
    }
    const amount = deleting ? null : parseRupees(form.amount)
    if (!deleting && !amount) return { reason: 'Enter a positive amount with up to two decimal places.', field:'amount' }
    const contributions = changeRecord(goal.contributions,entry,deleting ? null : {
      type: entry?.type ?? action, amount, date:form.date, notes:form.notes.trim(),
    })
    if (!contributions) return stale
    if (savedAmount(contributions) === null) return { reason:'This would leave insufficient savings on a withdrawal date.', field:'amount' }
    return save({ contributions })
  }
  return <FormDialog title={`${title}${deleting ? '?' : ''}`} submit={deleting ? title : details ? 'Save goal' : 'Save entry'} danger={deleting} onClose={onClose} onSave={submit}>
    {deleting ? <p>{entry ? `Remove the ${inr(entry.amount)} ${entry.type} from ${goal.name}?` : `Remove ${goal.name} and its entire contribution history?`} Your transactions will stay unchanged.</p> : details ? <>
      <label className="form-field">Goal name<input name="name" required maxLength={100} defaultValue={goal?.name}/></label>
      <CurrencyField label="Target amount" value={goal?.targetAmount}/>
      <label className="form-field">Target date<input name="targetDate" type="date" required min={goal?.targetDate < today ? goal.targetDate : today} defaultValue={goal?.targetDate}/></label>
      {!goal && <CurrencyField label="Initial savings (optional)" name="initial" optional/>}
    </> : <>
      <p>{goal.name} · {inr(savedAmount(goal.contributions))} saved. This changes goal progress only.</p>
      <CurrencyField value={entry?.amount}/>
      <label className="form-field">Date<input name="date" type="date" required max={today} defaultValue={entry?.date ?? today}/></label>
      <label className="form-field">Notes (optional)<textarea name="notes" maxLength={500} defaultValue={entry?.notes}/></label>
    </>}
  </FormDialog>
}

export default function SavingsGoalsView(props) {
  const { today, data, savingsGoals, saveChanges, isSample, locked } = props
  const [dialog, open] = useState(null)
  const [notice, notify] = useState('')
  const report = goalReport(savingsGoals,today)
  const editable = !isSample && !locked
  async function save(fields) {
    const next = changeRecord(savingsGoals,dialog.goal,fields)
    if (!next) return stale
    const result = await saveChanges({ savingsGoals:next })
    if (result.ok) notify(fields ? 'Savings updated.' : 'Goal deleted.')
    return result
  }
  return <Planning {...props} notice={notice} intro="Track money set aside for each goal. Allocations leave your balance unchanged."
    action={<button className="primary-button" onClick={() => open({action:'create'})}><Plus size={18}/>New goal</button>}>
    <Stats items={[[ 'Total target', inr(report.target)], ['Total saved', inr(report.saved)], ['Goals completed', `${report.completed} of ${savingsGoals.length}`]]}/>
    {report.saved > 0 && report.saved > data.balance && <p className="sample-notice">Your goals include more savings than your recorded balance.</p>}
    {!savingsGoals.length && <p className="panel">No goals yet. Set a target for an emergency fund, a trip or another milestone.</p>}
    <div className="plan-grid">{report.rows.map(({ goal, saved, remaining, status }) => {
      const show = (action, entry) => open({ action, goal, entry })
      return <article key={goal.id} className="panel plan-card">
        <div className="plan-line"><h2>{goal.name}</h2><span className={`plan-badge ${status === 'Overdue' ? 'over' : status === 'Due soon' ? 'warning' : ''}`}>{status}</span></div>
        <p><strong className="plan-amount">{inr(saved)}</strong> of {inr(goal.targetAmount)}</p>
        <Progress label={goal.name} value={saved} total={goal.targetAmount} tone={remaining ? 'goal-progress' : ''}/>
        <strong>{inr(remaining)} remaining</strong><p className="plan-detail">Target {dateLabel(goal.targetDate,{dateStyle:'medium'})}</p>
        {editable && <div className="plan-actions"><button className="primary-button" onClick={() => show('contribution')}>Add contribution</button>
          <button disabled={!saved} onClick={() => show('withdrawal')}>Withdraw</button><button onClick={() => show('edit')}>Edit</button><button className="remove" onClick={() => show('remove')}>Delete</button></div>}
        <details><summary>History ({goal.contributions.length})</summary>
          <div className="plan-list">{[...goal.contributions].reverse().sort((a,b) => b.date.localeCompare(a.date)).map(entry => <div key={entry.id}>
            <div className="plan-line"><span>{dateLabel(entry.date,{dateStyle:'medium'})}</span><strong>{entry.type === 'withdrawal' ? '−' : '+'}{inr(entry.amount)}</strong></div>
            <p className="plan-detail">{entry.notes}</p>
            {editable && <div className="plan-actions"><button onClick={() => show('correct',entry)}>Edit entry</button><button className="remove" onClick={() => show('erase',entry)}>Delete entry</button></div>}
          </div>)}</div>
        </details>
      </article>
    })}</div>
    {dialog && <GoalDialog dialog={dialog} today={today} save={save} onClose={() => open(null)}/>}
  </Planning>
}
