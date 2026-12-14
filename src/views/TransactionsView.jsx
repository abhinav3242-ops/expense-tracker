import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { filterTransactions } from '../utils/transactionFilters.js'
import TransactionFormDialog from '../components/transactions/TransactionFormDialog.jsx'
import DeleteTransactionDialog from '../components/transactions/DeleteTransactionDialog.jsx'
import TransactionToolbar from '../components/transactions/TransactionToolbar.jsx'
import TransactionList from '../components/transactions/TransactionList.jsx'
import '../styles/transactions.css'
import '../styles/forms.css'

const freshFilters = () => ({ query: '', type: 'all', category: 'all', range: 'all', from: '', to: '', sort: 'newest' })
const PAGE_SIZE = 20

export default function TransactionsView({ transactions, today, isSample, startTracking, storageError, addTransaction, updateTransaction, deleteTransaction }) {
  const [filters, setFilters] = useState(freshFilters)
  const [requestedPage, setPage] = useState(0)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [notice, setNotice] = useState('')
  const results = useMemo(() => filterTransactions(transactions, filters, today), [transactions, filters, today])
  const pageCount = Math.ceil(results.length / PAGE_SIZE)
  const page = Math.min(requestedPage, Math.max(0, pageCount - 1))
  const rows = results.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  const hasFilters = filters.query || filters.type !== 'all' || filters.category !== 'all' || filters.range !== 'all'

  function changeFilters(next) { setFilters(next); setPage(0) }
  async function save(draft) {
    const result = editing ? await updateTransaction(editing, draft) : await addTransaction(draft)
    if (result.ok) { setNotice(editing ? 'Transaction updated.' : 'Transaction added.'); setEditing(null) }
    return result
  }
  async function remove(original) {
    const result = await deleteTransaction(original)
    if (result.ok) {
      setNotice('Transaction deleted.')
      setDeleting(null)
      if (page > 0 && rows.length === 1) setPage(page - 1)
      requestAnimationFrame(() => document.querySelector('.results-summary')?.focus())
    }
    return result
  }

  return <div className="transactions-view">
    <div className="transactions-intro"><div><p className="page-description">A clear record of the money coming in and going out.</p></div>
      <button type="button" className="primary-button add-transaction-button" disabled={isSample && Boolean(storageError)} onClick={() => isSample ? startTracking() : setEditing(false)}><Plus size={18} />{isSample ? 'Start tracking' : 'Add transaction'}</button>
    </div>
    {isSample && <p className="sample-notice" role="status">Start tracking with ₹0 and an empty history. Your records stay in this browser.</p>}
    {notice && <div className="success-notice" role="status" aria-live="polite">{notice}<button type="button" aria-label="Dismiss message" onClick={() => setNotice('')}>×</button></div>}
    <TransactionToolbar filters={filters} setFilters={changeFilters} hasFilters={hasFilters} clearFilters={() => changeFilters(freshFilters())} />
    {filters.range === 'custom' && filters.to && filters.from > filters.to && <p role="alert" className="field-error">Choose an end date on or after the start date.</p>}
    <div className="results-summary" tabIndex={-1} role="status"><strong>{results.length} {results.length === 1 ? 'transaction' : 'transactions'}</strong>{hasFilters && <span>matching your filters</span>}</div>
    <TransactionList rows={rows} isSample={isSample} hasFilters={hasFilters} onEdit={setEditing} onDelete={setDeleting} />
    {pageCount > 1 && <div className="pagination"><button type="button" className="secondary-button" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page + 1} of {pageCount}</span><button type="button" className="secondary-button" disabled={page + 1 >= pageCount} onClick={() => setPage(page + 1)}>Next</button></div>}
    {editing !== null && <TransactionFormDialog transaction={editing} onClose={() => setEditing(null)} onSave={save} />}
    {deleting && <DeleteTransactionDialog transaction={deleting} onClose={() => setDeleting(null)} onDelete={remove} />}
  </div>
}
