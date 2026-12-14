import test from 'node:test'
import assert from 'node:assert/strict'
import { inr, parseRupees } from '../src/utils/currency.js'
import { createTransaction, removeTransaction, replaceTransaction, validateTransaction } from '../src/utils/transactions.js'
import { records } from '../src/data/sampleData.js'

test('rupees parse exactly, including Indian grouping and decimals', () => {
  assert.equal(parseRupees('₹ 12,34,567.89'), 123456789)
  assert.equal(parseRupees('1.15'), 115)
  assert.equal(parseRupees('0.01'), 1)
  assert.equal(parseRupees('3.5'), 350)
  for (const value of ['', '-5', '0', '1.006', '1e3', '2,00', '99999999999999999']) {
    assert.equal(parseRupees(value), null)
  }
})

test('displaying and re-saving a large amount preserves every paise', () => {
  for (const amount of [Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER - 4]) {
    assert.equal(parseRupees(inr(amount)), amount)
    assert.equal(inr(-amount), `-${inr(amount)}`)
  }
})

test('unique sample records validate, invalid fields are identified together', () => {
  const today = '2026-06-30'
  assert.equal(new Set(records.map(row => row.id)).size, 25)
  for (const row of records) assert.deepEqual(validateTransaction(row, today), {})
  const invalid = { ...records[0], name: ' ', date: '2026-02-29', category: 'Food', amount: 1.1 }
  assert.deepEqual(Object.keys(validateTransaction(invalid, today)).sort(), ['amount', 'category', 'date', 'name'])
  assert.ok(validateTransaction({ ...records[0], date: '2026-07-01' }, today).date)
})

test('create, edit and delete preserve transaction identity and creation history', () => {
  const source = [records[0]]
  const next = createTransaction(source, { name: 'Coffee', amount: 450, type: 'expense', category: 'Food', date: '2026-06-30', notes: '' }, 'new-id', '2026-06-30T12:00:00.000Z')
  assert.equal(next.length, 2)
  assert.equal(source.length, 1)
  const edited = replaceTransaction(next, 'new-id', { name: 'Coffee with friends' }, '2026-06-30T13:00:00.000Z')
  assert.equal(edited[0].id, 'new-id')
  assert.equal(edited[0].createdAt, '2026-06-30T12:00:00.000Z')
  assert.equal(edited[0].updatedAt, '2026-06-30T13:00:00.000Z')
  assert.equal(replaceTransaction(edited, 'missing', {}, 'now'), null)
  const deleted = removeTransaction(edited, 'new-id')
  assert.equal(deleted.some(row => row.id === 'new-id'), false)
  assert.equal(removeTransaction(deleted, 'missing'), null)
})
