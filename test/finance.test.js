import test from 'node:test'
import assert from 'node:assert/strict'
import { openingBalance, records } from '../src/data/sampleData.js'
import { summarize } from '../src/utils/finance.js'
import { inr, percent } from '../src/utils/currency.js'

test('June figures reconcile across all previews', () => {
  const data = summarize(records, openingBalance)
  assert.equal(data.months.length, 6)
  assert.equal(data.balance, 12450000)
  assert.equal(data.savings, 3250000)
  assert.equal(percent(data.rate), '43.3%')
  assert.equal(data.categories.reduce((sum, row) => sum + row.amount, 0), 4250000)
  assert.equal(data.trend.reduce((sum, row) => sum + row.expenses, 0), data.current.expenses)
  assert.equal(data.recent[0].date, '2026-06-30')
})

test('zero income, overspending and multiple same-day transactions', () => {
  const expense = { date: '2026-01-01', category: 'Food', type: 'expense', amount: 150 }
  assert.equal(summarize([]).rate, null)
  assert.equal(summarize([expense]).rate, null)
  const income = { ...expense, category: 'Salary', type: 'income' }
  assert.equal(summarize([income]).rate, 1)
  const data = summarize([expense, expense, income])
  assert.equal(data.rate, -1)
  assert.equal(data.trend[0].expenses, 300)
  assert.equal(inr(data.balance), '-₹1.5')
  assert.equal(inr(125000025), '₹12,50,000.25')
})

test('personal reporting fills missing months across years and preserves older balances', () => {
  const old = { type: 'income', amount: 50000, date: '2025-01-01' }
  const food = { type: 'expense', amount: 101, date: '2026-01-03', category: 'Food' }
  const report = summarize([old, food], 0, { periodKey: '2026-01' })
  assert.equal(report.balance, 49899)
  assert.equal(report.months.length, 6)
  assert.equal(report.months.at(-2).key, '2025-12')
  assert.equal(report.months.at(-2).income, 0)
  assert.equal(report.current.expenses, 101)
  assert.equal(report.rate, null)
  assert.equal(summarize([old], 0, { periodKey: '2026-01' }).current.income, 0)
})
