import { useState } from 'react'
import { CurrencyField, FormDialog } from '../shared/Planning.jsx'
import { categoryNames } from '../../data/categories.js'
import { parseRupees } from '../../utils/currency.js'
import { dateLabel, validDate } from '../../utils/dates.js'
import { occurrences, scheduleFields } from '../../utils/recurring.js'

export default function ScheduleFormDialog({ row, today, onClose, save }) {
  const [type, setType] = useState(row?.type ?? 'expense')
  const [dates, setDates] = useState({ startDate: row?.startDate ?? today, endDate: row?.endDate ?? '', frequency: row?.frequency ?? 'monthly' })
  function change(event) { setDates({ ...dates, [event.target.name]: event.target.value }) }
  const fields = validDate(dates.startDate) && scheduleFields({ ...dates, type, category: categoryNames[type][0], amount: 1, name: 'Preview', notes: '' },row,today)
  const preview = fields && !fields.reason ? occurrences(fields, fields.processedThrough) : []
  function submit(values) {
    const draft = scheduleFields({ ...values, amount: parseRupees(values.amount) }, row, today)
    return draft.reason ? draft : save(draft)
  }
  return <FormDialog title={row ? 'Edit schedule' : 'New schedule'} submit="Save schedule" onClose={onClose} onSave={submit}>
    <p>{row ? 'Changes apply after today. Existing transactions stay unchanged.' : 'Due dates post automatically when the app is open. You can review earlier dates before posting.'}</p>
    <div className="form-grid">
      <label className="form-field full-field">Description<input name="name" required maxLength={100} defaultValue={row?.name}/></label>
      <label className="form-field">Type<select name="type" value={type} onChange={e => setType(e.target.value)}><option value="expense">Expense</option><option value="income">Income</option></select></label>
      <label className="form-field">Category<select name="category" key={type} defaultValue={row?.type === type ? row.category : undefined}>{categoryNames[type].map(name => <option key={name}>{name}</option>)}</select></label>
      <CurrencyField value={row?.amount}/>
      <label className="form-field">Frequency<select name="frequency" value={dates.frequency} onChange={change}>{['weekly','monthly','yearly'].map(value => <option key={value} value={value}>{value[0].toUpperCase()+value.slice(1)}</option>)}</select></label>
      <label className="form-field">Start date<input type="date" name="startDate" required value={dates.startDate} onChange={change}/></label>
      <label className="form-field">End date (optional)<input type="date" name="endDate" min={dates.startDate} value={dates.endDate} onChange={change}/></label>
      <label className="form-field full-field">Notes (optional)<textarea name="notes" maxLength={500} defaultValue={row?.notes}/></label>
    </div>
    <p className="sample-notice" role="status">Next dates · {preview.map(date => dateLabel(date,{dateStyle:'medium'})).join(' · ') || 'None'}</p>
  </FormDialog>
}
