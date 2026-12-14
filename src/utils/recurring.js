import { validDate } from './dates.js'
import { changeRecord } from './records.js'
import { validateTransaction } from './transactions.js'

export function scheduleFields(fields, original, today) {
  const { startDate, frequency, type, category, amount } = fields
  const errors = validateTransaction({ ...fields, date: startDate }, '9999-12-31')
  if (errors.date) return { field: 'startDate', reason: 'Choose a valid start date.' }
  if (Object.keys(errors).length) return { field: Object.keys(errors)[0], reason: Object.values(errors)[0] }
  if (fields.endDate && (!validDate(fields.endDate) || fields.endDate < startDate)) {
    return { field: 'endDate', reason: 'The end date must be on or after the start date.' }
  }
  return { name: fields.name.trim(), amount, type, category, frequency, startDate,
    endDate: fields.endDate || null, notes: fields.notes.trim(), status: original?.status ?? 'active',
    anchorDay: Number(startDate.slice(8)), anchorMonth: Number(startDate.slice(5,7)),
    processedThrough: original ? later(original.processedThrough, today) : null }
}

const later = (a,b) => a && a > b ? a : b
const iso = date => date.getUTCFullYear() > 9999 ? null : date.toISOString().slice(0,10)

// Calculate from the anchor each time so a short month never moves the next payment.
function occurrence(schedule, index) {
  const date = new Date(schedule.startDate)
  if (schedule.frequency === 'weekly') date.setUTCDate(date.getUTCDate() + 7 * index)
  else {
    const month = schedule.anchorMonth - 1 + index * (schedule.frequency === 'monthly' ? 1 : 12)
    date.setUTCMonth(month + 1, 0)
    date.setUTCDate(Math.min(schedule.anchorDay, date.getUTCDate()))
  }
  return iso(date)
}

export function occurrences(schedule, after, through = '9999-12-31', count = 3) {
  const end = schedule.endDate && schedule.endDate < through ? schedule.endDate : through
  let index = 0
  if (after && after >= schedule.startDate) {
    const years = Number(after.slice(0,4)) - Number(schedule.startDate.slice(0,4))
    if (schedule.frequency === 'weekly') index = Math.floor((new Date(after) - new Date(schedule.startDate)) / 604800000) + 1
    else index = schedule.frequency === 'yearly' ? years : years * 12 + Number(after.slice(5,7)) - schedule.anchorMonth
  }
  const dates = []
  while (dates.length < count) {
    const date = occurrence(schedule, index++)
    if (!date || date > end) break
    if (!after || date > after) dates.push(date)
  }
  return dates
}

export function upcoming(schedules, today, through, count = 1) {
  return schedules.filter(row => row.status === 'active').flatMap(row =>
    occurrences(row, later(row.processedThrough,today), through, count).map(date => ({ row, date }))
  ).sort((a,b) => a.date.localeCompare(b.date))
}

export function toggleSchedule(row, today) {
  return row.status === 'active' ? { status: 'paused' } : { status: 'active', processedThrough: later(row.processedThrough, today) }
}

export function dueBatch(schedule, transactions, today) {
  if (schedule.status !== 'active') return []
  // Limit each review to one page. Unresolved later dates remain due.
  return occurrences(schedule, schedule.processedThrough, today, 50).map(date => {
    const exists = transactions.some(row => row.recurringScheduleId === schedule.id && row.scheduledDate === date)
    const match = transactions.some(row => row.date === date && row.category === schedule.category
      && row.type === schedule.type && row.amount === schedule.amount)
    return { date, exists, match }
  })
}

export function needsReview(schedule, batch, today, locks) {
  return batch.length > 0 && (!locks || schedule.reviewPending || batch.length > 12 || batch.some(item => item.match)
    || (!schedule.processedThrough && schedule.startDate < today))
}

export function resolveBatch(data, schedule, today, selected) {
  if (!data.recurringSchedules.includes(schedule)) return null
  const batch = dueBatch(schedule, data.transactions, today)
  if (!batch.length) return null
  const { name, category, amount, type, notes, id } = schedule
  const added = batch.filter(item => !item.exists && selected.includes(item.date)).map(({ date }) => ({
    id: `occurrence:${id}:${date}`, name, category, amount, type, notes, date,
    recurringScheduleId: id, scheduledDate: date,
  }))
  const timestamp = new Date().toISOString()
  const transactions = [...added.map(row => ({ ...row, createdAt: timestamp, updatedAt: timestamp })), ...data.transactions]
  const processedThrough = batch.at(-1).date
  const reviewPending = occurrences(schedule, processedThrough, today, 1).length > 0
  const recurringSchedules = changeRecord(data.recurringSchedules, schedule, { processedThrough, reviewPending })
  return { transactions, recurringSchedules }
}
