import TransactionRow from './TransactionRow.jsx'

export default function TransactionList({ rows, onEdit, onDelete, isSample, hasFilters }) {
  if (!rows.length) return <section className="transaction-empty panel" aria-live="polite">
    <span className="empty-mark">₹</span>
    <h2>{hasFilters ? 'No matching transactions' : 'No transactions yet'}</h2>
    <p>{hasFilters ? 'Try another search or clear the filters.' : 'Add your first income or expense to see it here.'}</p>
  </section>
  return <section className="transaction-table panel" aria-label="Transaction list" aria-live="polite">
    <div className="ledger-heading"><span aria-hidden="true"/><span>Description</span><span>Category</span><span>Date</span><span>Type</span><span className="amount-heading">Amount</span>{!isSample && <span>Actions</span>}</div>
    {rows.map(row => <TransactionRow key={row.id} transaction={row} onEdit={onEdit} onDelete={onDelete} isSample={isSample} />)}
  </section>
}
