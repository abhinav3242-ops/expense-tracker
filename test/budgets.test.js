import test from 'node:test'
import assert from 'node:assert/strict'
import { budgetReport, budgetStatus, copyBudgets, priorSpending } from '../src/utils/budgets.js'
import { summarize } from '../src/utils/finance.js'
import { changeRecord } from '../src/utils/records.js'
import { emptyPlan, planningError } from '../src/utils/financialValidation.js'

const month = '2027-01'
const food = { category: 'Food', month, limit: 100 }
const budgets = changeRecord([], null, food)
test('budget creation, editing, removal and duplicate detection', () => {
  const edited = changeRecord(budgets, budgets[0], { limit: 200 })
  assert.equal(edited[0].limit, 200)
  assert.ok(planningError({ ...emptyPlan(), transactions: [], budgets: [...budgets, ...changeRecord([], null, food)] }))
  assert.deepEqual(changeRecord(edited, edited[0], null), [])
  assert.equal(changeRecord(edited, budgets[0], null), null)
  assert.deepEqual([79,80,100,101].map(n => budgetStatus(n,100)[0]), ['On track','Approaching limit','Limit reached','Over budget'])
})
test('separate unbudgeted spending, month changes, prior comparable period and copy conflicts', () => {
  const row = { type:'expense', date:'2027-01-01', category:'Food', amount: 150 }
  const transactions = [row, { ...row, category:'Other' }, { ...row, type:'income' }, { ...row, date:'2026-12-31' }, { ...row, date:'2026-12-01' }]
  const report = budgetReport(budgets, month, summarize(transactions).categories)
  assert.equal(report.remaining, -50)
  assert.deepEqual(report.unbudgeted, [['Other',150]])
  assert.equal(priorSpending(transactions, month, '2027-01-15')[0].amount, 150)
  const copied = copyBudgets(budgets,'2027-02')
  assert.equal(copied.copied,1)
  assert.equal(copyBudgets(copied.budgets,'2027-02').skipped,1)
})
