import { categoryNames } from '../data/categories.js'
import { localDate, validDate } from './dates.js'

export function validateTransaction(row, today = localDate()) {
  const errors = {}
  if (typeof row.name !== 'string' || !row.name.trim() || row.name.length > 100) {
    errors.name = 'Enter a description of 1–100 characters.'
  }
  if (!Number.isSafeInteger(row.amount) || row.amount <= 0) {
    errors.amount = 'Enter an amount above ₹0 with up to two decimal places.'
  }
  if (typeof row.type !== 'string' || !Object.hasOwn(categoryNames, row.type)) errors.type = 'Choose Income or Expense.'
  else if (!categoryNames[row.type].includes(row.category)) errors.category = 'Choose a category.'
  if (!validDate(row.date) || row.date > today) errors.date = 'Choose a valid date up to today.'
  if (typeof row.notes !== 'string' || row.notes.length > 500) errors.notes = 'Use up to 500 characters.'
  return errors
}

export function createTransaction(transactions, draft, id, timestamp) {
  return [{ ...draft, id, createdAt: timestamp, updatedAt: timestamp }, ...transactions]
}

export function replaceTransaction(transactions, id, draft, timestamp) {
  if (!transactions.some(row => row.id === id)) return null
  return transactions.map(row => row.id === id
    ? { ...row, ...draft, id, createdAt: row.createdAt, updatedAt: timestamp }
    : row)
}

export function removeTransaction(transactions, id) {
  if (!transactions.some(row => row.id === id)) return null
  return transactions.filter(row => row.id !== id)
}
