import { monthOffset } from './dates.js'

export function filterTransactions(rows, filters, today) {
  const month = today?.slice(0, 7)
  const previous = filters.range === 'last-month' ? monthOffset(month, -1) : null
  const query = filters.query.trim().toLocaleLowerCase('en-IN')
  const filtered = rows.filter(row => {
    if (query && !row.name.toLocaleLowerCase('en-IN').includes(query)) return false
    if (filters.type !== 'all' && row.type !== filters.type) return false
    if (filters.category !== 'all' && row.category !== filters.category) return false
    if (filters.range === 'this-month') return row.date.startsWith(month) && row.date <= today
    if (previous) return row.date.startsWith(previous)
    if (filters.range !== 'all' && filters.from && row.date < filters.from) return false
    if (filters.range !== 'all' && filters.to && row.date > filters.to) return false
    return true
  })
  const compare = filters.sort === 'oldest'
    ? (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)
    : filters.sort === 'amount-high'
      ? (a, b) => b.amount - a.amount || b.date.localeCompare(a.date) || a.id.localeCompare(b.id)
      : filters.sort === 'amount-low'
        ? (a, b) => a.amount - b.amount || b.date.localeCompare(a.date) || a.id.localeCompare(b.id)
        : (a, b) => b.date.localeCompare(a.date) || (b.createdAt ?? '').localeCompare(a.createdAt ?? '') || b.id.localeCompare(a.id)
  return filtered.sort(compare)
}
