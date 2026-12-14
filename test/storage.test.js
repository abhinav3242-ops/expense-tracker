import test from 'node:test'
import assert from 'node:assert/strict'
import { coordinatedSave, parseStoredData, readStoredData, STORAGE_KEY, writeStoredData } from '../src/data/storage.js'

const row = {
  id: 'tx-1', name: 'Groceries', type: 'expense', amount: 12550, category: 'Food',
  date: '2026-06-14', notes: '', createdAt: '2026-06-14T10:00:00.000Z', updatedAt: '2026-06-14T10:00:00.000Z',
}
const data = { mode: 'personal', openingBalance: 0, transactions: [row] }

test('migration is read-only until save and concurrent stale snapshots cannot overwrite the winner', async () => {
  const raw = JSON.stringify({ ...data, version: 1, openingBalance: 350 })
  const store = memoryStorage({ [STORAGE_KEY]: raw })
  const migrated = readStoredData(store).data
  assert.deepEqual(migrated.transactions, [row])
  assert.deepEqual(migrated.budgets, [])
  assert.equal(store.getItem(STORAGE_KEY), raw)
  let queue = Promise.resolve()
  const locks = { request: (_, callback) => (queue = queue.then(callback)) }
  const results = await Promise.all([migrated, { ...migrated, transactions: [] }].map(doc => coordinatedSave({ ...doc, raw }, locks, store)))
  assert.deepEqual(results.map(result => result.ok), [true, false])
  assert.deepEqual(readStoredData(store).data, migrated)
  assert.equal(migrated.openingBalance, 350)
  assert.equal(migrated.version, 2)
})

test('damaged transactions cannot bypass planning validation or safe total checks', () => {
  const damaged = { ...data, version: 2, transactions: [row, null], budgets: [null], recurringSchedules: [], savingsGoals: [] }
  const recovered = parseStoredData(JSON.stringify(damaged))
  assert.equal(recovered.status, 'invalid')
  assert.deepEqual(recovered.data.transactions, [row])
  assert.deepEqual(recovered.data.budgets, [])
  assert.equal(parseStoredData(JSON.stringify({ ...damaged, openingBalance: Number.MAX_SAFE_INTEGER })).data, undefined)
})

test('read-only recovery never counts the same scheduled payment twice', () => {
  const payment = { ...row, recurringScheduleId: 'rent', scheduledDate: row.date }
  const result = parseStoredData(JSON.stringify({ ...data, version: 2, budgets: [], recurringSchedules: [], savingsGoals: [],
    transactions: [payment, { ...payment, date: '2026-06-15', id: 'other' }] }))
  assert.equal(result.status, 'invalid')
  assert.deepEqual(result.data.transactions, [payment])
})

test('malformed planning data never overwrites existing records', () => {
  const store = memoryStorage({ [STORAGE_KEY]: 'original' })
  for (const key of ['budgets','savingsGoals','recurringSchedules']) {
    assert.equal(writeStoredData({ ...data, [key]: [null] }, store).ok, false)
    assert.equal(store.getItem(STORAGE_KEY), 'original')
  }
})
function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial))
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key),
  }
}

test('personal storage round-trips valid data and preserves an empty history', () => {
  const storage = memoryStorage()
  assert.equal(readStoredData(storage).status, 'missing')
  assert.ok(writeStoredData(data, storage).ok)
  assert.deepEqual(readStoredData(storage).data.transactions, [row])
  const empty = { ...data, transactions: [] }
  assert.ok(writeStoredData(empty, storage).ok)
  assert.equal(writeStoredData({ ...data, raw: null }, storage).ok, false)
  assert.deepEqual(readStoredData(storage).data.transactions, [])
})

test('invalid, outdated, duplicate and malformed entries are rejected without modifying storage', () => {
  const examples = [
    'not-json',
    JSON.stringify({ ...data, version: 0 }),
    JSON.stringify({ version: 1, mode: 'personal', openingBalance: 0, transactions: [row, row] }),
    JSON.stringify({ ...data, version: 1, transactions: [{ ...row, amount: 0 }] }),
  ]
  for (const raw of examples) assert.equal(parseStoredData(raw).status, 'invalid')
  assert.deepEqual(parseStoredData(examples[2]).data.transactions, [row])
  const storage = memoryStorage({ [STORAGE_KEY]: examples[0] })
  const result = readStoredData(storage)
  assert.equal(result.status, 'invalid')
  assert.equal(storage.getItem(STORAGE_KEY), examples[0])
})

test('storage write failures return a visible error instead of throwing', () => {
  const storage = { setItem() { throw new Error('quota') } }
  assert.equal(writeStoredData(data, storage).ok, false)
})
