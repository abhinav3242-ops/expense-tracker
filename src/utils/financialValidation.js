import { categoryNames } from '../data/categories.js'
import { validDate } from './dates.js'
import { validateTransaction } from './transactions.js'
import { savedAmount } from './savingsGoals.js'

export const emptyPlan = () => ({ budgets: [], recurringSchedules: [], savingsGoals: [] })
export const positive = value => Number.isSafeInteger(value) && value > 0
const text = value => typeof value === 'string' && Boolean(value.trim())
const unique = values => new Set(values).size === values.length

function collection(rows, validate) {
  return Array.isArray(rows) && rows.every(row => row && text(row.id)
    && [row.createdAt, row.updatedAt].every(stamp => text(stamp) && Number.isFinite(Date.parse(stamp)))
    && validate(row)) && unique(rows.map(row => row.id))
}

function validSchedule(row) {
  return !Object.keys(validateTransaction({ ...row, date: row.startDate }, '9999-12-31')).length
    && ['weekly', 'monthly', 'yearly'].includes(row.frequency)
    && ['active', 'paused'].includes(row.status)
    && (row.reviewPending === undefined || typeof row.reviewPending === 'boolean')
    && row.anchorDay === Number(row.startDate.slice(8)) && row.anchorMonth === Number(row.startDate.slice(5, 7))
    && (row.endDate === null || (validDate(row.endDate) && row.endDate >= row.startDate))
    && (row.processedThrough === null || validDate(row.processedThrough))
}

function validGoal(goal) {
  if (!text(goal.name) || goal.name.length > 100 || !positive(goal.targetAmount) || !validDate(goal.targetDate)) return false
  if (!collection(goal.contributions, entry => ['contribution', 'withdrawal'].includes(entry.type)
    && positive(entry.amount) && validDate(entry.date) && typeof entry.notes === 'string' && entry.notes.length <= 500)) return false
  return savedAmount(goal.contributions) !== null
}

export function planningError({ budgets, recurringSchedules, savingsGoals }) {
  if (!collection(budgets, row => typeof row.month === 'string' && validDate(`${row.month}-01`) && categoryNames.expense.includes(row.category) && positive(row.limit))
    || !unique(budgets.map(row => `${row.month}/${row.category}`))) return 'Check for duplicate or invalid monthly budgets.'
  const limits = new Map()
  for (const row of budgets) {
    const total = (limits.get(row.month) ?? 0) + row.limit
    if (!Number.isSafeInteger(total)) return 'Monthly limits exceed the supported amount.'
    limits.set(row.month, total)
  }
  if (!collection(recurringSchedules, validSchedule)) return 'Check recurring dates, categories and amounts.'
  if (!collection(savingsGoals, validGoal)) return 'Check goal details. Withdrawals cannot exceed savings on any date.'
  if (![savingsGoals.reduce((n,g) => n + g.targetAmount, 0),
    savingsGoals.reduce((n,g) => g.contributions.reduce((s,c) => s + c.amount, n), 0)].every(Number.isSafeInteger)) return 'Savings exceed the supported amount.'
}
