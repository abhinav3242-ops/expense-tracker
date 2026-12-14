import { monthOffset } from './dates.js'
import { summarize } from './finance.js'
import { changeRecord } from './records.js'

export function budgetStatus(spent, limit) {
  if (spent > limit) return ['Over budget', 'over']
  if (spent === limit) return ['Limit reached', 'warning']
  if (spent / limit >= .8) return ['Approaching limit', 'warning']
  return ['On track', '']
}

export function budgetReport(budgets, month, categories) {
  const amounts = new Map(categories.map(({ name, amount }) => [name, amount]))
  const rows = budgets.filter(row => row.month === month).map(budget => {
    const spent = amounts.get(budget.category) ?? 0
    amounts.delete(budget.category)
    return { budget, spent, remaining: budget.limit - spent, status: budgetStatus(spent, budget.limit) }
  })
  const limit = rows.reduce((sum, row) => sum + row.budget.limit, 0)
  const spent = rows.reduce((sum, row) => sum + row.spent, 0)
  return { rows, limit, spent, remaining: limit - spent, unbudgeted: [...amounts],
    over: rows.filter(row => row.remaining < 0).length }
}

export function priorSpending(transactions, month, today) {
  const previous = monthOffset(month, -1)
  const eligible = month === today.slice(0,7) ? transactions.filter(row => row.date <= previous + today.slice(7)) : transactions
  return summarize(eligible, 0, { periodKey: previous, monthCount: 1 }).categories
}

export function copyBudgets(rows, month) {
  const previous = monthOffset(month, -1)
  const source = rows.filter(row => row.month === previous)
  const additions = source.filter(item => !rows.some(row => row.month === month && row.category === item.category))
  const budgets = additions.reduce((list, { category, limit }) => changeRecord(list, null, { category, limit, month }), rows)
  return { budgets, copied: additions.length, skipped: source.length - additions.length }
}
