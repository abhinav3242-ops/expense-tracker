import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { categoryNames } from '../../data/categories.js'
import { inr, parseRupees } from '../../utils/currency.js'
import { localDate } from '../../utils/dates.js'

const blankTransaction = () => ({ name: '', type: 'expense', amount: '', category: 'Food', date: localDate(), notes: '' })

export default function TransactionFormDialog({ transaction, onClose, onSave }) {
  const dialog = useRef(null)
  const [initial] = useState(() => transaction ? { ...transaction, amount: inr(transaction.amount).slice(1) } : blankTransaction())
  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useLayoutEffect(() => {
    const node = dialog.current
    node.showModal()
    node.querySelector('[name=name]').focus()
    return () => node.close()
  }, [])

  const dirty = Object.keys(initial).some(key => initial[key] !== form[key])
  useEffect(() => {
    if (!dirty) return
    const warn = event => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function cancel() {
    if (!dirty || window.confirm('Discard unsaved changes?')) onClose()
  }

  function changeType(type) {
    const nextCategory = categoryNames[type].includes(form.category) ? form.category : categoryNames[type][0]
    setForm(current => ({ ...current, type, category: nextCategory }))
    setErrors(current => ({ ...current, type: '', category: '' }))
  }

  async function submit(event) {
    event.preventDefault()
    const amount = parseRupees(form.amount)
    const draft = { name: form.name.trim(), type: form.type, amount, category: form.category, date: form.date, notes: form.notes.trim() }
    setSaving(true)
    const result = await onSave(draft)
    if (result.ok) onClose()
    else {
      setErrors(result.errors ?? { form: result.reason ?? 'Could not save this transaction.' })
      setSaving(false)
      requestAnimationFrame(() => dialog.current?.querySelector('[aria-invalid="true"]')?.focus())
    }
  }

  return <dialog ref={dialog} className="transaction-dialog" aria-labelledby="transaction-dialog-title" onCancel={event => { event.preventDefault(); cancel() }}>
    <form className="transaction-form" onSubmit={submit} noValidate>
      <div className="dialog-heading">
        <div><h2 id="transaction-dialog-title">{transaction ? 'Edit transaction' : 'Add transaction'}</h2><p>Record income or spending in your transaction history.</p></div>
        <button type="button" className="icon-button" aria-label="Close dialog" onClick={cancel}>×</button>
      </div>
      {transaction?.recurringScheduleId && <p>Changes apply only to this entry. Future payments follow the schedule.</p>}
      <div className="type-switch" role="group" aria-label="Transaction type">
        {['expense', 'income'].map(type => <button key={type} type="button" aria-pressed={form.type === type} onClick={() => changeType(type)}>{type === 'expense' ? 'Expense' : 'Income'}</button>)}
      </div>
      <div className="form-grid">
        <label className="form-field full-field">Description
          <input name="name" type="text" autoComplete="off" maxLength={100} placeholder="e.g. Weekly groceries" value={form.name} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'transaction-name-error' : undefined} onChange={event => setForm({ ...form, name: event.target.value })} />
          {errors.name && <span id="transaction-name-error" className="field-error">{errors.name}</span>}
        </label>
        <label className="form-field">Amount
          <span className="currency-input"><span aria-hidden="true">₹</span><input name="amount" type="text" inputMode="decimal" autoComplete="off" placeholder="0.00" value={form.amount} aria-invalid={Boolean(errors.amount)} aria-describedby={errors.amount ? 'transaction-amount-error' : undefined} onChange={event => setForm({ ...form, amount: event.target.value })} /></span>
          {errors.amount && <span id="transaction-amount-error" className="field-error">{errors.amount}</span>}
        </label>
        <label className="form-field">Date
          <input name="date" type="date" max={localDate()} value={form.date} aria-invalid={Boolean(errors.date)} aria-describedby={errors.date ? 'transaction-date-error' : undefined} onChange={event => setForm({ ...form, date: event.target.value })} />
          {errors.date && <span id="transaction-date-error" className="field-error">{errors.date}</span>}
        </label>
        <label className="form-field full-field">Category
          <select name="category" value={form.category} aria-invalid={Boolean(errors.category)} aria-describedby={errors.category ? 'transaction-category-error' : undefined} onChange={event => setForm({ ...form, category: event.target.value })}>
            {categoryNames[form.type].map(category => <option key={category} value={category}>{category}</option>)}
          </select>
          {errors.category && <span id="transaction-category-error" className="field-error">{errors.category}</span>}
        </label>
        <label className="form-field full-field">Notes (optional)
          <textarea name="notes" rows="3" maxLength={500} placeholder="Add a note…" value={form.notes} aria-invalid={Boolean(errors.notes)} aria-describedby={errors.notes ? 'transaction-notes-error' : undefined} onChange={event => setForm({ ...form, notes: event.target.value })} />
          {errors.notes && <span id="transaction-notes-error" className="field-error">{errors.notes}</span>}
        </label>
      </div>
      {errors.form && <p className="field-error" role="alert">{errors.form}</p>}
      <div className="dialog-actions"><button type="button" className="secondary-button" onClick={cancel}>Cancel</button><button type="submit" className="primary-button" disabled={saving}>{saving ? 'Saving…' : transaction ? 'Save changes' : 'Add transaction'}</button></div>
    </form>
  </dialog>
}
