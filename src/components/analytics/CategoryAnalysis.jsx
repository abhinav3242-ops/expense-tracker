import { useState } from 'react'
import { categoryNames } from '../../data/categories.js'
import { inr, percent } from '../../utils/currency.js'
import { dateLabel } from '../../utils/dates.js'

function percentage(value) {
  if (value && Math.abs(value) < .0005) return `${Number((value * 100).toPrecision(2))}%`
  return percent(value)
}

function CategoryChange({ row: { change, amount } }) {
  if (!change) return <span>+{inr(amount)} from ₹0</span>
  if (!change.delta) return <span>Unchanged</span>
  const increased = change.delta > 0
  return <span className={increased ? 'increased' : 'decreased'}>
    {increased && '+'}{inr(change.delta)} ({percentage(change.rate)})
  </span>
}

const formatDate = date => dateLabel(date, { day: 'numeric', month: 'short', year: 'numeric' })

export default function CategoryAnalysis({ report: { categories, current, previous, previousRange } }) {
  const [category, setCategory] = useState('')
  const rows = category ? categories.filter(row => row.name === category) : categories
  const comparable = previous.count > 0

  return <section className="panel category-analysis" aria-labelledby="category-heading">
    <div className="plan-line">
      <div>
        <h2 id="category-heading">Spending by category</h2>
        <p className="plan-detail">Share of total expenses · {inr(current.expenses)}</p>
      </div>
      <div className="category-filter">
        <label className="form-field"><span className="sr-only">Expense category</span>
          <select name="expenseCategory" autoComplete="off" value={category} onChange={event => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {categoryNames.expense.map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
        <button type="button" disabled={!category} onClick={() => setCategory('')} aria-label="Reset category filter">Reset</button>
      </div>
    </div>
    <div>
      <span role="status" className="sr-only">{rows.length ? `${category || 'All categories'}: ${rows.length} shown` : ''}</span>
      {!rows.length ? <p className="analytics-empty" role="status">{categories.length
        ? `No spending in ${category} during this period. Choose another category or reset the filter.`
        : 'No expenses recorded in this period. Try another date range.'}</p> : <>
        {comparable && <p className="plan-detail">Change from {formatDate(previousRange.from)} – {formatDate(previousRange.to)}</p>}
        <ol className="category-ranking" aria-label="Expense categories ranked by amount">
          {rows.map(row => <li key={row.name} value={row.rank}>
            <span className="category-name"><span className="sr-only">Rank </span>{row.rank}. {row.name}</span>
            <strong>{inr(row.amount)}</strong>
            <span className="category-track" aria-hidden="true"><span style={{ '--share': row.share }} /></span>
            <span className="category-share">{percentage(row.share)}<span className="sr-only"> of total expenses</span></span>
            {comparable && <span className="category-change"><span className="sr-only">Change from previous period </span><CategoryChange row={row} /></span>}
          </li>)}
        </ol>
      </>}
    </div>
  </section>
}
