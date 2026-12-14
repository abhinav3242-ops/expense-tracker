import test from 'node:test'
import assert from 'node:assert/strict'
import { records } from '../src/data/sampleData.js'
import { filterTransactions } from '../src/utils/transactionFilters.js'

const base = { query: '', type: 'all', category: 'all', from: '', to: '', sort: 'newest' }

test('search, type, category and date filters compose without changing source data', () => {
  const before = records.map(row => row.id)
  const results = filterTransactions(records, { ...base, query: 'GROC', type: 'expense', category: 'Food', from: '2026-06-01', to: '2026-06-30' })
  assert.deepEqual(results.map(row => row.name), ['Groceries', 'Weekly groceries'])
  assert.equal(filterTransactions(results, { ...base, from: '2026-06-26', to: '2026-06-26' }).length, 1)
  assert.deepEqual(records.map(row => row.id), before)
  assert.equal(filterTransactions(records, { ...base, query: '  ' }).length, records.length)
})

test('relative transaction filters use the supplied reporting date, including sample months', () => {
  const current = filterTransactions(records, { ...base, category: 'Food', range: 'this-month' }, '2026-06-30')
  assert.equal(current.length, 3)
  assert.equal(filterTransactions(records, { ...base, range: 'last-month' }, '2026-06-30').length, 2)
  assert.equal(filterTransactions(records, { ...base, range: 'this-month' }, '2026-06-06').length, 3)
})

test('transactions sort by date and amount in both directions', () => {
  const oldest = filterTransactions(records, { ...base, sort: 'oldest' })
  const newest = filterTransactions(records, base)
  const low = filterTransactions(records, { ...base, sort: 'amount-low' })
  const high = filterTransactions(records, { ...base, sort: 'amount-high' })
  assert.equal(oldest[0].date, '2026-01-01')
  assert.equal(newest[0].date, '2026-06-30')
  assert.ok(low[0].amount <= low.at(-1).amount)
  assert.ok(high[0].amount >= high.at(-1).amount)
})
