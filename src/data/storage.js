import { validateTransaction } from '../utils/transactions.js'
import { validDate } from '../utils/dates.js'
import { emptyPlan, planningError } from '../utils/financialValidation.js'

export const STORAGE_KEY = 'expense-tracker:v1'
export const STORAGE_VERSION = 2

function validStoredTransaction(row) {
  if (!row || typeof row !== 'object') return false
  const errors = validateTransaction(row, '9999-12-31')
  return typeof row.type === 'string' && !Object.keys(errors).length && typeof row.id === 'string' && row.id.trim().length > 0
    && [row.createdAt, row.updatedAt].every(value => typeof value === 'string' && Number.isFinite(Date.parse(value)))
}

export function parseStoredData(raw) {
  if (raw == null) return { status: 'missing' }
  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { status: 'invalid', reason: 'The saved transaction data could not be read.' }
  }
  if (!parsed || ![1, STORAGE_VERSION].includes(parsed.version) || parsed.mode !== 'personal') {
    return { status: 'invalid', reason: 'The saved transaction data uses an unsupported format.' }
  }
  if (!Number.isSafeInteger(parsed.openingBalance) || parsed.openingBalance < 0) {
    return { status: 'invalid', reason: 'The saved opening balance is invalid.' }
  }
  if (!Array.isArray(parsed.transactions)) {
    return { status: 'invalid', reason: 'The saved transaction list is invalid.' }
  }
  if (parsed.version === 1) {
    if (Object.keys(emptyPlan()).some(key => key in parsed)) return { status:'invalid', reason:'Unexpected planning data in an older record. Saving paused.' }
    parsed = { ...parsed, ...emptyPlan(), version: STORAGE_VERSION }
  }
  const ids = new Set()
  const occurrences = new Set()
  const transactions = parsed.transactions.filter(row => {
    if (!validStoredTransaction(row) || ids.has(row.id)) return false
    if ('recurringScheduleId' in row || 'scheduledDate' in row) {
      if (typeof row.recurringScheduleId !== 'string' || !row.recurringScheduleId.trim() || !validDate(row.scheduledDate)) return false
      const occurrence = `${row.recurringScheduleId}:${row.scheduledDate}`
      if (occurrences.has(occurrence)) return false
      occurrences.add(occurrence)
    }
    ids.add(row.id)
    return true
  })
  if (!Number.isSafeInteger(transactions.reduce((sum, row) => sum + row.amount, parsed.openingBalance))) {
    return { status: 'invalid', reason: 'Transactions exceed the supported total.' }
  }
  const error = planningError(parsed)
  if (error || transactions.length !== parsed.transactions.length) {
    const data = error ? { ...parsed, transactions, ...emptyPlan() } : { ...parsed, transactions }
    return { status: 'invalid', data, reason: error ?? 'Some records are damaged or duplicated. Showing readable records only. Saving is paused to protect the original data.' }
  }
  return { status: 'valid', data: parsed }
}

export function readStoredData(storage) {
  try {
    const raw = (storage ?? window.localStorage).getItem(STORAGE_KEY)
    return { ...parseStoredData(raw), raw }
  } catch {
    return { status: 'unavailable', reason: 'Browser storage is unavailable.' }
  }
}

export function writeStoredData(data, storage) {
  try {
    const target = storage ?? window.localStorage
    if (data.raw !== undefined && target.getItem(STORAGE_KEY) !== data.raw) {
      return { ok: false, reason: 'Records changed in another tab. Reload before saving.' }
    }
    const raw = JSON.stringify({
      version: STORAGE_VERSION,
      mode: 'personal',
      openingBalance: data.openingBalance,
      transactions: data.transactions,
      budgets: data.budgets ?? [],
      recurringSchedules: data.recurringSchedules ?? [],
      savingsGoals: data.savingsGoals ?? [],
    })
    const checked = parseStoredData(raw)
    if (checked.status !== 'valid') return { ok: false, reason: checked.reason }
    target.setItem(STORAGE_KEY, raw)
    return { ok: true, raw }
  } catch {
    return { ok: false, reason: 'Your changes could not be saved in this browser.' }
  }
}

export async function coordinatedSave(data, locks = globalThis.navigator?.locks, storage) {
  const save = () => writeStoredData(data, storage)
  try {
    return locks ? await locks.request(STORAGE_KEY, save) : save()
  } catch {
    return { ok: false, reason: 'Could not coordinate saving. Please retry.' }
  }
}


