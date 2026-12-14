import { useLayoutEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { inr, percent } from '../../utils/currency.js'

export function Planning({ intro, action, isSample, startTracking, locked, children, notice }) {
  return <div className="planning">
    <div className="plan-line"><p className="page-description">{intro}</p>
      {isSample ? <button className="primary-button" disabled={locked} onClick={startTracking}>Start tracking</button> : !locked && action}</div>
    {notice && <p className="success-notice" role="status">{notice}</p>}
    {children}
  </div>
}

export function Stats({ items }) {
  return <dl className="panel plan-stats">{items.map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
}

export function Progress({ label, value, total, tone = '' }) {
  const ratio = value / total
  return <div className={`plan-progress ${tone}`}>
    <progress aria-label={label} value={Math.min(1, ratio)} max="1" />
    <strong>{percent(ratio)}</strong>
  </div>
}

export function CurrencyField({ label = 'Amount', name = 'amount', value, onChange, optional }) {
  return <label className="form-field">{label}<span className="currency-input"><span aria-hidden="true">₹</span>
    <input name={name} autoComplete="off" required={!optional} inputMode="decimal" placeholder="0.00" defaultValue={value ? inr(value).slice(1) : ''} onChange={onChange} />
  </span></label>
}

export function FormDialog({ title, submit, onClose, onSave, danger, children }) {
  const ref = useRef(null)
  const dirty = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useLayoutEffect(() => {
    const node = ref.current
    node.showModal()
    node.querySelector(danger ? '.secondary-button' : 'input,select,textarea')?.focus()
    const warn = event => { if (dirty.current) event.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => { node.close(); window.removeEventListener('beforeunload', warn) }
  }, [danger])
  function cancel() {
    if (!busy && (!dirty.current || window.confirm('Discard unsaved changes?'))) onClose()
  }
  async function save(event) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const fields = new FormData(form)
    setBusy(true)
    const result = await onSave(Object.fromEntries(fields), fields)
    if (result.ok) onClose()
    else {
      setBusy(false)
      setError(result.reason)
      form.elements.namedItem(result.field)?.focus()
    }
  }
  return <dialog ref={ref} className="transaction-dialog" aria-labelledby="plan-dialog-title" onCancel={e => { e.preventDefault(); cancel() }}>
    <form className="transaction-form" onSubmit={save} onChange={() => { dirty.current = true; setError('') }}>
      <div className="dialog-heading"><h2 id="plan-dialog-title">{title}</h2><button type="button" className="icon-button" aria-label="Close dialog" onClick={cancel}><X /></button></div>
      {children}
      {error && <p role="alert" className="field-error">{error}</p>}
      <div className="dialog-actions"><button type="button" className="secondary-button" onClick={cancel}>Cancel</button><button disabled={busy} className={danger ? 'danger-button' : 'primary-button'}>{busy ? 'Saving…' : submit}</button></div>
    </form>
  </dialog>
}
