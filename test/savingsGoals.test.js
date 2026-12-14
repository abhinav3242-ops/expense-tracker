import test from 'node:test'
import assert from 'node:assert/strict'
import { goalReport, newGoal, savedAmount } from '../src/utils/savingsGoals.js'
import { changeRecord } from '../src/utils/records.js'
import { emptyPlan, planningError } from '../src/utils/financialValidation.js'

const today = '2026-12-14'
const goal = newGoal('Trip',1000,'2027-01-01',500,today)
test('deadlines, changed targets, overfunding, independent goal deletion', () => {
  const goals = changeRecord([],null,goal)
  const updated = changeRecord(goals,goals[0],{ targetAmount: 250 })
  const combined = changeRecord(updated,null,goal)
  const report = goalReport(combined,today)
  assert.equal(report.saved,1000)
  assert.equal(report.completed,1)
  assert.equal(report.remaining,500)
  assert.equal(report.rows[1].status,'Due soon')
  assert.equal(goalReport(changeRecord(combined,combined[0],null),'2027-01-02').rows[0].status,'Overdue')
})
test('withdrawals reopen goals and corrections cannot create negative historical balances', () => {
  const withdrawal = { type:'withdrawal', amount:1, date:today, notes:'' }
  const entries = changeRecord(goal.contributions,null,withdrawal)
  assert.equal(savedAmount(entries),499)
  assert.equal(goalReport([{...goal,targetAmount:500, contributions:entries}],today).completed,0)
  const bad = changeRecord(entries,entries[0],{ date:'2026-12-15' })
  assert.equal(savedAmount(bad),null)
  assert.ok(planningError({ ...emptyPlan(),transactions:[],savingsGoals:changeRecord([],null,{...goal,contributions:bad}) }))
})
