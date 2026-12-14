import { useState } from 'react'
import { Plus } from 'lucide-react'
import { FormDialog, Planning, Stats } from '../components/shared/Planning.jsx'
import ScheduleFormDialog from '../components/recurring/ScheduleFormDialog.jsx'
import { inr } from '../utils/currency.js'
import { dateLabel } from '../utils/dates.js'
import { dueBatch, occurrences, resolveBatch, toggleSchedule, upcoming } from '../utils/recurring.js'
import { changeRecord, stale } from '../utils/records.js'

export default function RecurringView(props) {
  const { recurringSchedules, transactions, today, saveChanges, isSample, locked } = props
  const [dialog, open] = useState(null)
  const [notice, notify] = useState('')
  const close = () => open(null)
  const original = dialog?.row
  const entries = recurringSchedules.map(row => {
    const [next] = occurrences(row,row.processedThrough,undefined,1)
    const batch = dueBatch(row,transactions,today)
    const status = !next || (row.status === 'paused' && row.endDate && row.endDate <= today) ? 'Completed' : row.status === 'paused' ? 'Paused' : 'Active'
    return { row, batch, next, status }
  }).sort((a,b) => (a.next ?? '').localeCompare(b.next ?? ''))
  const groups = ['Active','Paused','Completed'].map(name => entries.filter(entry => entry.status === name))
  const remaining = upcoming(recurringSchedules,today,`${today.slice(0,7)}-31`,5)
  async function save(row, fields, message) {
    const next = changeRecord(recurringSchedules,row,fields)
    if (!next) return stale
    const result = await saveChanges({ recurringSchedules: next })
    if (result.ok) notify(message)
    return result
  }
  async function review(_, form) {
    if (dialog.transactions !== transactions || dialog.today !== today) return stale
    const changes = resolveBatch(props,original,today,form.getAll('post'))
    if (!changes) return stale
    const result = await saveChanges(changes)
    if (result.ok) notify(`Recorded ${changes.transactions.length - transactions.length} of ${dialog.batch.length} due entries.`)
    return result
  }
  return <Planning {...props} notice={notice} intro="Plan regular payments and income. Only recorded entries affect your balance."
    action={<button className="primary-button" onClick={() => open({ type:'form' })}><Plus size={18}/>New schedule</button>}>
    <Stats items={[[ 'Active schedules', groups[0].length],['Upcoming this month', remaining.length],['Paused',groups[1].length]]}/>
    {!entries.length && <p className="panel">No schedules yet. Add regular income, rent or a subscription to get started.</p>}
    {groups.map(group => group.length > 0 && <section key={group[0].status} className="panel plan-list">
      <h2>{group[0].status} schedules</h2>
      {group.map(({ row, next, status, batch }) => <article className="plan-card" key={row.id}>
        <div className="plan-line"><strong>{row.name}</strong><strong className={row.type === 'expense' ? 'amount-expense' : 'amount-income'}>{row.type === 'expense' ? '−' : '+'}{inr(row.amount)}</strong></div>
        <div className="plan-line"><span className="plan-detail">{row.category} · {row.frequency} {row.endDate && `· Ends ${dateLabel(row.endDate,{ dateStyle:'medium' })}`}</span>
          {status === 'Active' && <span className={`plan-badge ${batch.length ? 'warning' : ''}`}>{batch.length ? 'Due' : 'Next'} {dateLabel(next,{dateStyle:'medium'})}</span>}</div>
        {!isSample && !locked && <div className="plan-actions">
          {batch.length ? <button className="primary-button" onClick={() => open({type:'review',row,batch,transactions,today})}>Review due entries ({batch.length})</button> : <>
            <button className="secondary-button" onClick={() => open({type:'form',row})}>Edit</button>
            {status !== 'Completed' && <button onClick={() => save(row,toggleSchedule(row,today),status === 'Paused' ? 'Resumed from the next scheduled date.' : 'Schedule paused.')}>{status === 'Paused' ? 'Resume' : 'Pause'}</button>}
            <button className="remove" onClick={() => open({type:'delete',row})}>Delete</button>
          </>}
        </div>}
      </article>)}
    </section>)}
    {dialog?.type === 'form' && <ScheduleFormDialog row={original} today={today} onClose={close} save={draft => save(original,draft,'Schedule saved.')}/>}
    {dialog?.type === 'delete' && <FormDialog title="Delete schedule?" submit="Delete schedule" danger onClose={close} onSave={() => save(original,null,'Schedule deleted.')}>
      <p>Stop {original.name}? Previously recorded transactions will stay in your history.</p></FormDialog>}
    {dialog?.type === 'review' && <FormDialog title={`Review ${original.name}`} submit="Confirm entries" onClose={close} onSave={review}>
      <p>Checked dates will be recorded at {inr(original.amount)} each. Unchecked dates will be permanently skipped. Review up to 50 at a time.</p>
      {dialog.batch.map(item => <label key={item.date}><input type="checkbox" name="post" value={item.date} disabled={item.exists} defaultChecked={!item.exists && !item.match}/> {dateLabel(item.date,{dateStyle:'medium'})} {item.exists ? '· Already recorded' : item.match ? '· Possible duplicate' : ''}</label>)}
    </FormDialog>}
  </Planning>
}
