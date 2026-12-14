import test from 'node:test'
import assert from 'node:assert/strict'
import { writeStoredData, parseStoredData } from '../src/data/storage.js'
import { newGoal, goalReport } from '../src/utils/savingsGoals.js'
import { budgetReport } from '../src/utils/budgets.js'
import { scheduleFields, resolveBatch, dueBatch } from '../src/utils/recurring.js'
import { changeRecord } from '../src/utils/records.js'
import { summarize } from '../src/utils/finance.js'

test('scheduled income, budgeted rent and savings reconcile after reload and payment corrections', () => {
  const today = '2027-01-05'
  const rent = { type: 'expense', category:'Housing', amount:1500000, name:'Rent', startDate:today, notes:'', frequency:'monthly' }
  const salary = { ...rent, type:'income', category:'Salary', name:'Salary', amount:7500000 }
  let doc = { openingBalance:0, transactions:[], budgets:changeRecord([],null,{ month:'2027-01', category:'Housing', limit:1500000 }),
    savingsGoals:changeRecord([],null,newGoal('Trip',2000000,'2027-05-01',1000000,today)),recurringSchedules:[] }
  for (const fields of [salary,rent]) {
    doc.recurringSchedules = changeRecord(doc.recurringSchedules,null,scheduleFields(fields))
    doc = { ...doc, ...resolveBatch(doc,doc.recurringSchedules.at(-1),today,[today]) }
  }
  const { raw } = writeStoredData(doc,{ setItem(){} })
  const { data } = parseStoredData(raw)
  assert.equal(goalReport(data.savingsGoals,today).saved,1000000)
  assert.equal(summarize(data.transactions).balance,6000000)
  const rows = changeRecord(data.transactions,data.transactions[0],{amount:1450000})
  const report = summarize(rows)
  assert.equal(report.balance,6050000)
  assert.equal(budgetReport(data.budgets,'2027-01',report.categories).remaining,50000)
  assert.deepEqual(dueBatch(data.recurringSchedules[1],rows,today),[])
  assert.equal(parseStoredData(JSON.stringify({ ...data, transactions:[...rows,{...rows[0],id:'duplicate'}] })).status,'invalid')
})
