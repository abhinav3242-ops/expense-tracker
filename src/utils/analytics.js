import { budgetReport } from './budgets.js'
import { monthOffset, validDate } from './dates.js'
import { goalReport } from './savingsGoals.js'

function paise(value) {
  if (!Number.isSafeInteger(value)) throw new RangeError('Expected a safe integer amount in paise.')
  return value
}

// Supply the same reporting date as the dashboard, including its fixed sample date.
export function getRangeBounds(today, selection = '6m') {
  if (!validDate(today)) throw new RangeError('Invalid reporting date.')
  const year = today.slice(0, 4)
  let from, to = today
  if (['3m', '6m', '12m'].includes(selection)) {
    from = `${monthOffset(today.slice(0, 7), 1 - parseInt(selection, 10))}-01`
  } else if (selection === 'thisYear') {
    from = `${year}-01-01`
  } else if (selection === 'previousYear') {
    const previous = String(Number(year) - 1).padStart(4, '0')
    from = `${previous}-01-01`
    to = `${previous}-12-31`
  } else {
    from = selection?.from
    to = selection?.to
  }
  if (!validDate(from) || !validDate(to) || from > to || to > today) {
    throw new RangeError('Choose an inclusive date range ending by the reporting date.')
  }
  return { from, to }
}

function precedingRange({ from, to }) {
  const start = Date.parse(from)
  const end = start - 86400000
  const first = end - (Date.parse(to) - start)
  if (first < Date.parse('0001-01-01')) return null
  return { from: new Date(first).toISOString().slice(0, 10), to: new Date(end).toISOString().slice(0, 10) }
}

function inRange(date, range) {
  return range && date >= range.from && date <= range.to
}

function bucket() {
  return { income: 0, expenses: 0, count: 0, amounts: new Map() }
}

function record(bucket, { type, category, amount }) {
  bucket.count++
  if (type === 'income') bucket.income = paise(bucket.income + amount)
  else {
    bucket.expenses = paise(bucket.expenses + amount)
    bucket.amounts.set(category, paise((bucket.amounts.get(category) ?? 0) + amount))
  }
}

function totals({ income, expenses, count }) {
  const savings = paise(income - expenses)
  return { income, expenses, savings, rate: income ? savings / income : null, count }
}

function change(value, baseline) {
  if (!(baseline > 0)) return null
  const delta = paise(value - baseline)
  return { delta, rate: delta / baseline }
}

function categoryReport({ amounts, expenses }, previous) {
  return [...amounts].sort(([a, x], [b, y]) => y - x || a.localeCompare(b, 'en'))
    .map(([name, amount], index) => ({ name, amount, rank: index + 1, share: amount / expenses,
      change: change(amount, previous?.amounts.get(name)) }))
}

export function categoryTrend(months, category) {
  return months.map(({ key, expenses, categories }) => ({ key,
    expenses: category ? categories.find(row => row.name === category)?.amount ?? 0 : expenses }))
}

function aggregateLedger({ transactions, openingBalance = 0 }, range, previousRange) {
  const selected = bucket()
  const prior = bucket()
  const monthly = new Map()
  const yearly = new Map()
  const last = range.to.slice(0, 7)
  for (let key = range.from.slice(0, 7); ; key = monthOffset(key, 1)) {
    monthly.set(key, bucket())
    yearly.set(key.slice(0, 4), bucket())
    if (key === last) break
  }

  const posted = new Set()
  let balance = paise(openingBalance)
  for (const row of transactions) {
    // The original occurrence survives edits to the actual ledger date.
    if (row.recurringScheduleId) {
      const identity = `${row.recurringScheduleId}:${row.scheduledDate}`
      if (posted.has(identity)) continue
      posted.add(identity)
    }
    const amount = paise(row.amount)
    balance = paise(balance + (row.type === 'income' ? amount : -amount))
    if (inRange(row.date, range)) {
      record(selected, row)
      record(monthly.get(row.date.slice(0, 7)), row)
      record(yearly.get(row.date.slice(0, 4)), row)
    } else if (inRange(row.date, previousRange)) record(prior, row)
  }

  const current = totals(selected)
  const previous = totals(prior)
  const changes = {}
  for (const key of ['income', 'expenses', 'savings']) {
    changes[key] = current.count ? change(current[key], previous[key]) : null
  }
  changes.rate = current.rate == null || previous.rate == null ? null : current.rate - previous.rate
  const months = Array.from(monthly, ([key, group]) => ({ key, ...totals(group), categories: categoryReport(group) }))
  const years = Array.from(yearly, ([key, group]) => ({ key, ...totals(group) }))
  return { balance, current, previous, changes, months, years, categories: categoryReport(selected, prior) }
}

function budgetAnalytics(budgets, ledgerMonths, range) {
  const byMonth = new Map()
  for (const budget of budgets) {
    if (!byMonth.has(budget.month)) byMonth.set(budget.month, [])
    byMonth.get(budget.month).push(budget)
  }
  const history = new Map()
  const months = ledgerMonths.map(({ key, categories, expenses }) => {
    // Partial months retain the original limit and only include selected purchases.
    const limits = byMonth.get(key) ?? []
    limits.reduce((sum, row) => paise(sum + paise(row.limit)), 0)
    const report = budgetReport(limits, key, categories)
    const rows = report.rows.map(row => {
      const { category, limit } = row.budget
      const utilization = row.spent / limit
      const stats = history.get(category) ?? { name: category, months: 0, over: 0, unused: 0, overAmount: 0, utilization: 0 }
      stats.months++
      stats.utilization += utilization
      if (row.remaining < 0) {
        stats.over++
        stats.overAmount = paise(stats.overAmount - row.remaining)
      } else if (row.remaining > 0) stats.unused++
      history.set(category, stats)
      return { ...row, utilization }
    })
    const partial = range.from > `${key}-01` || (range.to.startsWith(key)
      && new Date(Date.parse(range.to) + 86400000).toISOString().startsWith(key))
    return { key, ...report, rows, partial, unbudgetedAmount: expenses - report.spent }
  })
  const categories = Array.from(history.values(), ({ utilization, ...stats }) => ({
    ...stats, averageUtilization: utilization / stats.months,
  }))
  const unbudgetedAmount = months.reduce((sum, month) => paise(sum + month.unbudgetedAmount), 0)
  return { months, categories, unbudgetedAmount, repeated: categories.filter(row => row.over >= 2) }
}

function uniqueRecords(records) {
  const seen = new Set()
  return records.filter(({ id }) => {
    if (!id) return true
    if (seen.has(id)) return false
    seen.add(id)
    return true
  })
}

function goalAnalytics(goals, today, range, ledgerMonths) {
  const allocations = new Map(ledgerMonths.map(({ key }) => [key, { key, contributions: 0, withdrawals: 0 }]))
  const validGoals = []
  let invalidTargets = 0
  // Current progress uses the full history. Only the allocation trend is date-filtered.
  for (const goal of uniqueRecords(goals)) {
    if (!Number.isSafeInteger(goal.targetAmount) || goal.targetAmount <= 0) {
      invalidTargets++
      continue
    }
    const contributions = uniqueRecords(goal.contributions)
    validGoals.push({ ...goal, contributions })
    for (const entry of contributions) {
      paise(entry.amount)
      if (!inRange(entry.date, range)) continue
      const month = allocations.get(entry.date.slice(0, 7))
      const field = entry.type === 'withdrawal' ? 'withdrawals' : 'contributions'
      month[field] = paise(month[field] + entry.amount)
    }
  }
  const report = goalReport(validGoals, today)
  paise(report.target)
  paise(report.saved)
  const rows = report.rows.map(row => ({ ...row, progress: paise(row.saved) / row.goal.targetAmount }))
  const months = Array.from(allocations.values(), month => ({ ...month, allocation: month.contributions - month.withdrawals }))
  return { ...report, rows, months, invalidTargets, active: rows.length - report.completed,
    overdue: rows.filter(row => row.status === 'Overdue').length,
    dueSoon: rows.filter(row => row.status === 'Due soon').length }
}

function uniquePeak(rows, field) {
  let highest = 0
  let peak = null
  for (const row of rows) {
    if (row[field] > highest) {
      highest = row[field]
      peak = row
    } else if (row[field] === highest) peak = null
  }
  return peak
}

function buildInsights({ months, categories, changes, current, previous }, budgets, goals) {
  const insights = []
  if (changes.expenses?.delta) insights.push({ type: 'expenseChange', ...changes.expenses })
  if (current.count && previous.count && current.savings !== previous.savings) {
    // Absolute changes remain meaningful when savings cross zero.
    insights.push({ type: 'savingsChange', delta: paise(current.savings - previous.savings) })
  } else if (current.savings < 0) {
    insights.push({ type: 'deficit', amount: -current.savings })
  }
  const top = uniquePeak(categories, 'amount')
  if (top) insights.push({ type: 'highestCategory', name: top.name, amount: top.amount, share: top.share })
  const overages = budgets.categories.filter(row => row.over).sort((a, b) => b.over - a.over
    || b.overAmount - a.overAmount || a.name.localeCompare(b.name, 'en'))
  for (const row of overages) {
    insights.push({ type: 'budgetOverage', name: row.name, months: row.over, configured: row.months, amount: row.overAmount })
  }
  if (goals.completed) insights.push({ type: 'completedGoals', count: goals.completed, total: goals.rows.length })
  const allocated = goals.months.reduce((sum, month) => paise(sum + month.allocation), 0)
  if (allocated) insights.push({ type: 'goalActivity', amount: allocated })
  const shifted = categories.filter(row => row.change?.delta)
  const largest = uniquePeak(shifted.map(row => ({ ...row, magnitude: Math.abs(row.change.delta) })), 'magnitude')
  if (largest && categories.length > 1) insights.push({ type: 'categoryChange', name: largest.name, ...largest.change })
  const active = months.filter(month => month.count)
  if (active.length > 1) {
    const spending = uniquePeak(active, 'expenses')
    const saving = uniquePeak(active, 'savings')
    if (spending) insights.push({ type: 'highestExpenseMonth', key: spending.key, amount: spending.expenses })
    if (saving) insights.push({ type: 'highestSavingsMonth', key: saving.key, amount: saving.savings })
  }
  return insights
}

// Accept one financial document. Schedules never contribute directly to the ledger.
export function analyzeFinances(data, today, selection) {
  const range = getRangeBounds(today, selection)
  const previousRange = precedingRange(range)
  const ledger = aggregateLedger(data, range, previousRange)
  const budgets = budgetAnalytics(data.budgets ?? [], ledger.months, range)
  const goals = goalAnalytics(data.savingsGoals ?? [], today, range, ledger.months)
  return { range, previousRange, ...ledger, budgets, goals, insights: buildInsights(ledger, budgets, goals) }
}
