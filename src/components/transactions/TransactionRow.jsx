import { Pencil, Trash2 } from 'lucide-react'
import { categories } from '../../data/categories.js'
import { inr } from '../../utils/currency.js'
import { dateLabel } from '../../utils/dates.js'

export default function TransactionRow({ transaction, onEdit, onDelete, isSample }) {
  const { icon: Icon, color } = categories[transaction.category] ?? categories.Other
  const income = transaction.type === 'income'
  return <article className="ledger-row">
    <span className="category-icon ledger-icon" style={{ '--category': color }} aria-hidden="true"><Icon size={18} /></span>
    <div className="ledger-description"><strong>{transaction.name}</strong>{transaction.recurringScheduleId && <small>Recurring · Recorded</small>}{transaction.notes && <small>{transaction.notes}</small>}</div>
    <div className="ledger-meta"><span className="ledger-category">{transaction.category}</span><time className="ledger-date" dateTime={transaction.date}>{dateLabel(transaction.date, { day: 'numeric', month: 'short', year: 'numeric' })}</time><span className={`type-badge ${income ? 'type-income' : 'type-expense'}`}>{income ? 'Income' : 'Expense'}</span></div>
    <strong className={`ledger-amount ${income ? 'amount-income' : 'amount-expense'}`}>{income ? '+' : '−'}{inr(transaction.amount)}</strong>
    {!isSample && <div className="row-actions"><button type="button" aria-label={`Edit ${transaction.name}`} onClick={() => onEdit(transaction)}><Pencil size={16} /></button><button type="button" aria-label={`Delete ${transaction.name}`} onClick={() => onDelete(transaction)}><Trash2 size={16} /></button></div>}
  </article>
}
