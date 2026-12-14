import { useLayoutEffect, useRef, useState } from 'react'
import { dateLabel } from '../../utils/dates.js'
import { inr } from '../../utils/currency.js'

export default function DeleteTransactionDialog({ transaction, onClose, onDelete }) {
  const dialog = useRef(null)
  const [error, setError] = useState('')
  useLayoutEffect(() => {
    const node = dialog.current
    node.showModal()
    node.querySelector('.secondary-button').focus()
    return () => node.close()
  }, [])

  async function confirm() {
    const result = await onDelete(transaction)
    if (result.ok) onClose()
    else setError(result.reason ?? 'Could not delete this transaction.')
  }

  return <dialog ref={dialog} className="transaction-dialog confirm-dialog" aria-labelledby="delete-dialog-title" onCancel={event => { event.preventDefault(); onClose() }} onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    {transaction && <div className="transaction-form">
      <div className="dialog-heading"><div><h2 id="delete-dialog-title">Delete transaction?</h2><p>This transaction will be removed from your records.</p></div><button className="icon-button" aria-label="Close dialog" onClick={onClose}>×</button></div>
      <div className="delete-summary"><strong>{transaction.name}</strong><span>{inr(transaction.amount)} · {transaction.category} · {dateLabel(transaction.date, { day: 'numeric', month: 'short', year: 'numeric' })}</span></div>
      {transaction.recurringScheduleId && <p>This occurrence will stay deleted. Future dates are unaffected.</p>}
      {error && <p role="alert" className="field-error">{error}</p>}
      <div className="dialog-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="button" className="danger-button" onClick={confirm}>Delete transaction</button></div>
    </div>}
  </dialog>
}
