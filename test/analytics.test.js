import test from 'node:test'
import assert from 'node:assert/strict'
import { openingBalance, records } from '../src/data/sampleData.js'
import { samplePlan } from '../src/data/samplePlanningData.js'
import { analyzeFinances, getRangeBounds, categoryTrend } from '../src/utils/analytics.js'

const today = '2024-03-15'
const range = { from: '2024-02-29', to: '2024-03-01' }
const expense = (date, amount, category = 'Food') => ({ type: 'expense', date, amount, category })
const income = (date, amount) => ({ type: 'income', date, amount, category: 'Salary' })
const report = (transactions, extra = {}) => analyzeFinances({ transactions, ...extra }, today, range)

test('calendar presets include the current partial month and cross years', () => {
  assert.deepEqual(getRangeBounds(today), { from: '2023-10-01', to: today })
  assert.equal(getRangeBounds(today, '3m').from, '2024-01-01')
  assert.equal(getRangeBounds(today, '12m').from, '2023-04-01')
  assert.equal(getRangeBounds(today, 'thisYear').from, '2024-01-01')
  assert.deepEqual(getRangeBounds('2025-01-01', 'previousYear'), { from: '2024-01-01', to: '2024-12-31' })
  assert.throws(() => getRangeBounds(today, { ...range, from: '2024-02-30' }), RangeError)
  assert.throws(() => getRangeBounds(today, { from: today, to: range.from }), RangeError)
})

test('both endpoints count, empty months stay visible and balance uses all dates', () => {
  const transactions = [income('2023-12-30', 7), income('2023-12-31', 301),
    expense('2024-02-29', 102), expense('2024-03-01', 1)]
  const result = analyzeFinances({ transactions, openingBalance: 50 }, today,
    { from: '2023-12-31', to: '2024-02-29' })
  assert.deepEqual(result.months.map(m => [m.key, m.savings]), [['2023-12', 301], ['2024-01', 0], ['2024-02', -102]])
  assert.deepEqual(result.years.map(y => [y.key, y.savings]), [['2023', 301], ['2024', -102]])
  assert.equal(result.current.savings, 199)
  assert.equal(result.balance, 255)
})

test('sample totals reconcile and empty personal history stays empty', () => {
  const sample = analyzeFinances({ mode: 'sample', transactions: records, openingBalance, ...samplePlan }, '2026-06-30')
  assert.equal(sample.current.expenses, 27900000)
  assert.equal(sample.balance, 12450000)
  assert.equal(sample.goals.completed, 1)
  const empty = analyzeFinances({ mode: 'personal', transactions: [] }, today)
  assert.equal(empty.current.income, 0)
  assert.equal(empty.current.expenses, 0)
  assert.equal(empty.current.rate, null)
  assert.equal(empty.balance, 0)
  assert.equal(empty.goals.target, 0)
  assert.deepEqual(empty.categories, [])
  assert.deepEqual(empty.insights, [])
})

test('rates preserve negative savings and distinguish zero income from zero expenses', () => {
  const pay = income(range.from, 101)
  const bill = expense(range.to, 202)
  assert.equal(report([pay]).current.rate, 1)
  assert.deepEqual(report([pay]).categories, [])
  assert.equal(report([bill]).current.rate, null)
  assert.equal(report([pay, bill]).current.savings, -101)
  assert.equal(report([pay, bill]).current.rate, -1)
})

test('previous period is adjacent and equally long with positive baselines only', () => {
  const result = report([expense('2024-02-26', 500), expense('2024-02-27', 60),
    expense('2024-02-28', 40), expense(range.from, 125), income(range.to, 300)])
  assert.deepEqual(result.previousRange, { from: '2024-02-27', to: '2024-02-28' })
  assert.deepEqual(result.changes.expenses, { delta: 25, rate: .25 })
  assert.equal(result.changes.income, null)
  assert.equal(result.changes.savings, null)
  assert.equal(report([expense(range.to, 10)]).changes.expenses, null)
  assert.equal(report([expense('2024-02-27', 10)]).changes.expenses, null)
})

test('savings rate differences require income in both periods and preserve the sign', () => {
  const prior = [income('2024-02-27', 200), expense('2024-02-28', 100)]
  const pay = income(range.from, 200)
  assert.equal(report([...prior, pay]).changes.rate, .5)
  assert.equal(report([...prior, pay, expense(range.to, 300)]).changes.rate, -1)
  assert.equal(report([...prior, expense(range.to, 20)]).changes.rate, null)
  assert.equal(report([pay]).changes.rate, null)
})

test('category shares, ranks, changes and filtered trends use expenses alone', () => {
  const result = report([expense('2024-02-27', 50), expense('2024-02-28', 50, 'Other'),
    expense(range.from, 70), expense(range.to, 5), expense(range.to, 25, 'Other'), income(range.to, 500)])
  assert.deepEqual(result.categories, [
    { name: 'Food', rank: 1, amount: 75, share: .75, change: { delta: 25, rate: .5 } },
    { name: 'Other', rank: 2, amount: 25, share: .25, change: { delta: -25, rate: -.5 } },
  ])
  assert.deepEqual(categoryTrend(result.months, 'Other').map(row => row.expenses), [0, 25])
  assert.deepEqual(categoryTrend(result.months).map(row => row.expenses), [70, 30])
  assert.equal(result.current.expenses, 100)
})

test('new category spending keeps its full-period share without inventing percentage growth', () => {
  const food = expense(range.from, 101)
  const result = report([expense('2024-02-28', 303, 'Other'), food, expense(range.to, 303, 'Other')])
  assert.equal(result.previous.count, 1)
  assert.deepEqual(result.categories[1], { name: 'Food', rank: 2, amount: 101, share: .25, change: null })
  assert.deepEqual(result.categories[0].change, { delta: 0, rate: 0 })
  assert.equal(report([food]).previous.count, 0)
  assert.deepEqual(categoryTrend(result.months, 'Housing').map(row => row.expenses), [0, 0])
})

test('monthly budgets separate overage, unused limits and unbudgeted purchases', () => {
  const budgets = [ { month: '2024-02', category: 'Food', limit: 100 },
    { month: '2024-03', category: 'Food', limit: 200 }, { month: '2024-03', category: 'Other', limit: 80 } ]
  const result = report([expense('2024-02-28', 900), expense(range.from, 150),
    expense(range.to, 50), expense(range.to, 20, 'Housing')], { budgets })
  const [feb, mar] = result.budgets.months
  assert.equal(feb.remaining, -50)
  assert.equal(mar.remaining, 230)
  assert.equal(mar.unbudgetedAmount, 20)
  assert.equal(mar.rows[1].utilization, 0)
  assert.deepEqual(result.budgets.categories[0], { name: 'Food', months: 2, over: 1, unused: 1,
    overAmount: 50, averageUtilization: .875 })
  assert.equal(report([expense(range.from, 25)]).budgets.months[0].unbudgetedAmount, 25)
})

test('budget history counts only configured months and separates unbudgeted spending across partial months', () => {
  const budgets = ['2024-01', '2024-03'].map(month => ({ month, category: 'Food', limit: 100 }))
  const posted = { ...expense('2024-01-31', 101), recurringScheduleId: 'food', scheduledDate: '2024-01-30' }
  const transactions = [expense('2024-01-01', 900), posted, { ...posted }, income('2024-01-31', 500),
    expense('2024-02-03', 50), expense('2024-03-01', 105), expense('2024-03-01', 23, 'Other')]
  const { budgets: result } = analyzeFinances({ budgets, transactions }, today, { from: '2024-01-31', to: '2024-03-01' })
  assert.equal(result.unbudgetedAmount, 73)
  assert.deepEqual(result.months.map(m => [m.limit, m.spent, m.remaining, m.partial]),
    [[100, 101, -1, true], [0, 0, 0, false], [100, 105, -5, true]])
  assert.deepEqual(result.repeated.map(row => [row.name, row.over, row.months]), [['Food', 2, 2]])
  assert.deepEqual(report([expense(range.to, 101)], { budgets }).budgets.repeated, [])
})

test('current goal progress includes earlier savings while allocations respect the range', () => {
  const goal = { targetDate: '2024-03-10', targetAmount: 100, contributions: [
    { date: '2024-02-01', type: 'contribution', amount: 100 },
    { date: range.from, type: 'withdrawal', amount: 60 },
    { date: range.to, type: 'contribution', amount: 30 },
    { date: today, type: 'contribution', amount: 10 },
  ] }
  const savingsGoals = [goal, { ...goal, targetAmount: 60 }, { ...goal, targetDate: '2024-04-01', contributions: [] }]
  const { current, balance, goals } = report([], { savingsGoals })
  assert.equal(current.savings, 0)
  assert.equal(balance, 0)
  assert.equal(goals.saved, 160)
  assert.equal(goals.remaining, 120)
  assert.equal(goals.rows[0].progress, .8)
  assert.equal(goals.rows[1].remaining, 0)
  assert.deepEqual([goals.completed, goals.active, goals.overdue, goals.dueSoon], [1, 2, 1, 1])
  assert.deepEqual(goals.months.map(row => row.allocation), [-120, 60])
  assert.throws(() => report([], { savingsGoals: [{ ...goal, contributions: goal.contributions.slice(1) }] }), RangeError)
})

test('goal activity is unique per goal and leaves ledger, categories and budgets unchanged', () => {
  const entry = { id: 'a', date: range.from, type: 'contribution', amount: 151 }
  const withdrawal = { id: 'b', date: range.to, type: 'withdrawal', amount: 20 }
  const goal = { id: 'one', targetAmount: 100, targetDate: today, contributions: [entry, entry, withdrawal, withdrawal] }
  const transactions = [income(range.from, 200), expense(range.to, 90)]
  const budgets = [{ month: '2024-03', category: 'Food', limit: 100 }]
  const base = report(transactions, { budgets })
  const result = report(transactions, { budgets, savingsGoals: [goal, goal, { ...goal, id: 'two', contributions: [entry] }] })
  for (const key of ['current', 'balance', 'categories', 'budgets']) assert.deepEqual(result[key], base[key])
  assert.equal(result.goals.saved, 282)
  assert.equal(result.goals.rows[0].progress, 1.31)
  assert.equal(result.goals.remaining, 0)
  assert.deepEqual(result.goals.months.map(m => [m.contributions, m.withdrawals]), [[302, 0], [0, 20]])
})

test('invalid targets cannot produce progress or completed goals', () => {
  const savingsGoals = [0, -1, 1.2, NaN, undefined].map(targetAmount => ({ targetAmount, contributions: [] }))
  const { goals } = report([], { savingsGoals })
  assert.equal(goals.invalidTargets, 5)
  assert.equal(goals.completed, 0)
  assert.deepEqual(goals.rows, [])
})

test('edited occurrences count once by original identity and schedules never post in analytics', () => {
  const edited = { ...expense(range.to, 41), id: 'a', scheduledDate: range.from, recurringScheduleId: 's' }
  const transactions = Object.freeze([edited, { ...edited, id: 'b' }, { ...edited, id: 'c', scheduledDate: range.to },
    expense(range.to, 41)])
  const result = report(transactions, { recurringSchedules: samplePlan.recurringSchedules })
  assert.equal(result.current.expenses, 123)
  assert.equal(result.months[0].expenses, 0)
  assert.equal(result.categories[0].amount, 123)
  assert.equal(result.balance, -123)
})

test('insights omit ties and zero values and are independent of transaction order', () => {
  const rows = [income(range.from, 300), expense(range.from, 50), expense(range.to, 50, 'Other')]
  assert.deepEqual(report(rows).insights, [{ type: 'highestSavingsMonth', key: '2024-02', amount: 250 }])
  rows.push(expense(range.to, 1))
  const insights = report(rows).insights
  assert.deepEqual(insights, report([...rows].reverse()).insights)
  assert.ok(insights.some(row => row.type === 'highestExpenseMonth' && row.amount === 51))
  assert.ok(insights.some(row => row.type === 'highestCategory' && row.name === 'Food'))
})

test('sample insights describe recorded peaks, shares and single overages without invented changes', () => {
  const { insights } = analyzeFinances({ transactions: records, ...samplePlan }, '2026-06-30')
  const facts = Object.fromEntries(insights.map(item => [item.type, item]))
  assert.equal(facts.highestCategory.name, 'Other')
  assert.equal(facts.highestCategory.share, 24000000 / 27900000)
  assert.equal(facts.highestExpenseMonth.key, '2026-04')
  assert.equal(facts.highestSavingsMonth.amount, 3250000)
  assert.equal(facts.budgetOverage.amount, 50000)
  assert.equal(facts.budgetOverage.months, 1)
  assert.equal(facts.completedGoals.count, 1)
  assert.equal(facts.expenseChange, undefined)
})

test('expense and savings changes preserve direction across deficits and avoid zero baselines', () => {
  for (const difference of [-50, 50]) {
    const { insights } = report([income('2024-02-27', 80), expense('2024-02-28', 100),
      income(range.from, 80), expense(range.to, 100 + difference)])
    assert.equal(insights.find(row => row.type === 'expenseChange').delta, difference)
    assert.equal(insights.find(row => row.type === 'savingsChange').delta, -difference)
  }
  const { insights } = report([income('2024-02-27', 100), expense(range.from, 5)])
  assert.ok(!insights.some(row => row.type === 'expenseChange'))
  assert.ok(!report([expense(range.from, 5)]).insights.some(row => row.type.endsWith('Change')))
})

test('repeated budget insights count only configured months and goal activity stays date-scoped', () => {
  const budgets = ['2024-02', '2024-03'].map(month => ({ month, category: 'Food', limit: 100 }))
  const savingsGoals = [{ targetAmount: 200, targetDate: today, contributions: [
    { date: '2024-02-01', amount: 100, type: 'contribution' },
    { date: range.to, amount: 30, type: 'withdrawal' },
  ] }]
  const { insights } = report([expense(range.from, 101), expense(range.to, 102)], { budgets, savingsGoals })
  const over = insights.find(row => row.type === 'budgetOverage')
  assert.deepEqual([over.months, over.configured, over.amount], [2, 2, 3])
  assert.deepEqual(report([], { savingsGoals }).insights, [{ type: 'goalActivity', amount: -30 }])
})

test('paise remain exact up to the safe limit and unsafe amounts are rejected', () => {
  const max = Number.MAX_SAFE_INTEGER
  assert.equal(report([income(range.from, max - 1), income(range.to, 1)]).current.income, max)
  assert.throws(() => report([income(range.from, max), income(range.to, 1)]), RangeError)
  assert.throws(() => report([expense(range.from, 1.5)]), RangeError)
  assert.throws(() => report([], { budgets: ['Food', 'Other'].map(category => ({
    month: '2024-03', category, limit: max,
  })) }), RangeError)
})
