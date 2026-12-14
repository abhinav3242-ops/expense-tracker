import { categories } from '../../data/categories.js'
import { inr } from '../../utils/currency.js'
import { dateLabel } from '../../utils/dates.js'

export default function RecentTransactions({ rows }) {
  return <section className="panel" id="recent" tabIndex={-1}>
    <div className="recent-heading"><h2>Recent transactions</h2><a href="#transactions">View all</a></div>
    {!rows.length && <p>No transactions yet</p>}
    {rows.map(row => {
      const { icon: Icon, color } = categories[row.category] ?? categories.Other
      const income = row.type === 'income'
      return <div className="transaction" key={row.id}>
        <span className="category-icon" style={{ '--category': color }}><Icon size={18} /></span>
        <div><strong>{row.name}</strong><small>{row.category}</small></div>
        <time dateTime={row.date}>{dateLabel(row.date, { day: 'numeric', month: 'short' })}</time>
        <b>{income ? '+' : '−'}{inr(row.amount)}</b>
      </div>
    })}
  </section>
}
