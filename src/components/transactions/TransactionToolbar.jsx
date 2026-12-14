import { Search, SlidersHorizontal, X } from 'lucide-react'
import { categoryNames } from '../../data/categories.js'

export default function TransactionToolbar({ filters, setFilters, clearFilters, hasFilters }) {
  const categories = [...categoryNames.expense, ...categoryNames.income]
  return <section className="transaction-toolbar panel" aria-label="Search and filter transactions">
    <label className="search-control"><Search size={18} aria-hidden="true"/><span className="sr-only">Search transactions</span><input type="search" autoComplete="off" name="transaction-search" placeholder="Search transactions…" value={filters.query} onChange={event => setFilters({ ...filters, query: event.target.value })} />{filters.query && <button type="button" aria-label="Clear search" onClick={() => setFilters({ ...filters, query: '' })}><X size={16} /></button>}</label>
    <div className="filter-controls">
      <label className="sr-only" htmlFor="type-filter">Transaction type</label><select id="type-filter" value={filters.type} onChange={event => setFilters({ ...filters, type: event.target.value })}><option value="all">All types</option><option value="income">Income</option><option value="expense">Expense</option></select>
      <label className="sr-only" htmlFor="category-filter">Category</label><select id="category-filter" value={filters.category} onChange={event => setFilters({ ...filters, category: event.target.value })}><option value="all">All categories</option>{categories.map(category => <option key={category}>{category}</option>)}</select>
      <label className="sr-only" htmlFor="date-filter">Date range</label><select id="date-filter" value={filters.range} onChange={event => setFilters({ ...filters, range: event.target.value })}><option value="all">All time</option><option value="this-month">This month</option><option value="last-month">Last month</option><option value="custom">Custom range</option></select>
      <label className="sr-only" htmlFor="sort-filter">Sort transactions</label><select id="sort-filter" value={filters.sort} onChange={event => setFilters({ ...filters, sort: event.target.value })}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="amount-high">Amount: high to low</option><option value="amount-low">Amount: low to high</option></select>
    </div>
    {filters.range === 'custom' && <div className="custom-date-range"><label>From <input aria-label="Start date" type="date" value={filters.from} max={filters.to || undefined} onChange={event => setFilters({ ...filters, from: event.target.value })} /></label><label>To <input aria-label="End date" type="date" min={filters.from || undefined} value={filters.to} onChange={event => setFilters({ ...filters, to: event.target.value })} /></label></div>}
    {hasFilters && <button type="button" className="clear-filters" onClick={clearFilters}><SlidersHorizontal size={15} />Clear filters</button>}
  </section>
}
