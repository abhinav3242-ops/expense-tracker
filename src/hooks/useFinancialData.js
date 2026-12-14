import { useCallback, useEffect, useState } from 'react'
import { readStoredData, STORAGE_KEY, coordinatedSave } from '../data/storage.js'
import { emptyPlan } from '../utils/financialValidation.js'
import { newId } from '../utils/records.js'
import { createTransaction, removeTransaction, replaceTransaction, validateTransaction } from '../utils/transactions.js'

function initialState() {
  const stored = readStoredData()
  return {
    ...(stored.status === 'valid' ? {
      budgets: stored.data.budgets, recurringSchedules: stored.data.recurringSchedules, savingsGoals: stored.data.savingsGoals,
    } : emptyPlan()),
    mode: 'personal', raw: stored.raw,
    openingBalance: stored.data?.openingBalance ?? 0,
    transactions: stored.data?.transactions ?? [], storageError: stored.reason ?? null,
    locked: Boolean(stored.reason),
  }
}

function now() {
  return new Date().toISOString()
}

export default function useFinancialData() {
  const [state, setState] = useState(initialState)

  const commit = useCallback(async (next) => {
    if (next.locked) return { ok: false, reason: next.storageError }
    const total = next.transactions.reduce((sum, row) => sum + row.amount, next.openingBalance)
    if (!Number.isSafeInteger(total)) return { ok: false, reason: 'The total exceeds the supported amount.' }
    const result = await coordinatedSave(next)
    if (!result.ok) {
      setState(current => current.raw === next.raw ? { ...current, storageError: result.reason } : current)
      return result
    }
    setState(current => current.raw === next.raw ? { ...next, raw: result.raw, storageError: null } : current)
    return { ok: true }
  }, [])

  useEffect(() => {
    const handleStorage = event => {
      if (event.key === STORAGE_KEY || event.key === null) setState(initialState())
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const startTracking = useCallback(() => state.mode === 'sample' && commit({
    ...state,
    ...emptyPlan(), mode: 'personal', openingBalance: 0, transactions: [],
  }), [commit, state])

  const addTransaction = useCallback((draft) => {
    const errors = validateTransaction(draft)
    if (Object.keys(errors).length) return { ok: false, errors }
    const timestamp = now()
    return commit({ ...state, mode: 'personal', openingBalance: state.mode === 'sample' ? 0 : state.openingBalance,
      transactions: createTransaction(state.mode === 'sample' ? [] : state.transactions, draft, newId(), timestamp) })
  }, [commit, state])

  const updateTransaction = useCallback((original, draft) => {
    const { id } = original
    if (!state.transactions.includes(original)) return { ok: false, reason: 'Records changed. Reopen this transaction to edit it.' }
    const errors = validateTransaction(draft)
    if (Object.keys(errors).length) return { ok: false, errors }
    const transactions = replaceTransaction(state.transactions, id, draft, now())
    if (!transactions) return { ok: false, reason: 'This transaction is no longer available.' }
    return commit({ ...state, mode: 'personal', transactions })
  }, [commit, state])

  const deleteTransaction = useCallback((original) => {
    const { id } = original
    if (!state.transactions.includes(original)) return { ok: false, reason: 'Records changed. Check the latest record before deleting.' }
    const transactions = removeTransaction(state.transactions, id)
    if (!transactions) return { ok: false, reason: 'This transaction is no longer available.' }
    return commit({ ...state, mode: 'personal', transactions })
  }, [commit, state])

  return {
    ...state,
    saveChanges: changes => state.mode === 'personal' ? commit({ ...state, ...changes }) : { ok: false, reason: 'Start tracking first.' },
    isSample: state.mode === 'sample',
    startTracking,
    addTransaction,
    updateTransaction,
    deleteTransaction,
  }
}
