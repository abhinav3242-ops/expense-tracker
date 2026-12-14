import { changeRecord } from './records.js'

export function savedAmount(entries) {
  let saved = 0
  for (const entry of [...entries].sort((a,b) => a.date.localeCompare(b.date))) {
    saved += entry.type === 'withdrawal' ? -entry.amount : entry.amount
    if (saved < 0 || !Number.isSafeInteger(saved)) return null
  }
  return saved
}

export function goalReport(goals, today) {
  const rows = goals.map(goal => {
    const saved = savedAmount(goal.contributions)
    const remaining = Math.max(0, goal.targetAmount - saved)
    const days = (new Date(goal.targetDate) - new Date(today)) / 86400000
    const status = !remaining ? 'Completed' : days < 0 ? 'Overdue' : days <= 30 ? 'Due soon' : 'In progress'
    return { goal, saved, remaining, status }
  })
  const target = rows.reduce((total, row) => total + row.goal.targetAmount, 0)
  const saved = rows.reduce((total, row) => total + row.saved, 0)
  const remaining = rows.reduce((total, row) => total + row.remaining, 0)
  return { rows, saved, target, remaining, completed: rows.filter(row => !row.remaining).length }
}

export function newGoal(name, targetAmount, targetDate, initial, today) {
  const contributions = initial ? changeRecord([], null, { amount: initial, date: today, type: 'contribution', notes: 'Initial savings' }) : []
  return { name, targetAmount, targetDate, contributions }
}
