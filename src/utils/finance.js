import { dateLabel, monthOffset } from './dates.js'

export function summarize(records, openingBalance = 0, { periodKey, monthCount = 6 } = {}) {
  const ordered = [...records].sort((a, b) => a.date.localeCompare(b.date)
    || (a.createdAt ?? '').localeCompare(b.createdAt ?? ''))
  const monthly = new Map()
  let balance = openingBalance
  for (const row of ordered) {
    const key = row.date.slice(0, 7)
    if (!monthly.has(key)) monthly.set(key, {
      key, label: dateLabel(row.date, { month: 'short' }), income: 0, expenses: 0,
    })
    const income = row.type === 'income'
    monthly.get(key)[income ? 'income' : 'expenses'] += row.amount
    balance += income ? row.amount : -row.amount
  }
  const latestKey = periodKey ?? [...monthly.keys()].at(-1)
  const keys = periodKey
    ? Array.from({ length: monthCount }, (_, index) => monthOffset(periodKey, index - monthCount + 1))
    : [...monthly.keys()]
  const months = keys.map(key => monthly.get(key) ?? {
    key, label: dateLabel(`${key}-01`, { month: 'short' }), income: 0, expenses: 0,
  })
  const current = monthly.get(latestKey) ?? {
    key: latestKey, label: latestKey ? dateLabel(`${latestKey}-01`, { month: 'short' }) : undefined,
    income: 0, expenses: 0,
  }
  const savings = current.income - current.expenses
  const totals = new Map()
  const trend = []
  for (const row of ordered) {
    if (!latestKey || !row.date.startsWith(latestKey) || row.type === 'income') continue
    totals.set(row.category, (totals.get(row.category) ?? 0) + row.amount)
    const label = dateLabel(row.date, { day: 'numeric', month: 'short' })
    if (trend.at(-1)?.label === label) trend.at(-1).expenses += row.amount
    else trend.push({ label, expenses: row.amount })
  }
  const categories = Array.from(totals, ([name, amount]) => ({ name, amount }))
    .filter(item => item.amount > 0).sort((a, b) => b.amount - a.amount)
  return {
    months, current, balance, savings, rate: current.income ? savings / current.income : null,
    categories, trend, recent: ordered.slice(-5).reverse(),
    period: latestKey ? dateLabel(`${latestKey}-01`, { month: 'long', year: 'numeric' }) : 'No records',
  }
}
