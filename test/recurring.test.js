import test from 'node:test'
import assert from 'node:assert/strict'
import { dueBatch, occurrences, needsReview, resolveBatch, scheduleFields, toggleSchedule } from '../src/utils/recurring.js'
import { changeRecord } from '../src/utils/records.js'
import { writeStoredData } from '../src/data/storage.js'

function make(startDate = '2027-01-31', frequency = 'monthly', endDate = null) {
  return changeRecord([], null, scheduleFields({ name:'Rent', type:'expense', amount:100, category:'Housing', notes:'', frequency, startDate, endDate }))[0]
}
test('clamp a short month and recover the preferred day, including leap years', () => {
  assert.deepEqual(occurrences(make()), ['2027-01-31','2027-02-28','2027-03-31'])
  assert.deepEqual(occurrences(make('2024-02-29','yearly'),'2026-02-28'), ['2027-02-28','2028-02-29','2029-02-28'])
  assert.deepEqual(occurrences(make('2026-12-25','weekly','2027-01-08'),'2026-12-25'), ['2027-01-01','2027-01-08'])
  assert.deepEqual(occurrences(make('9999-12-31')), ['9999-12-31'])
})
test('single document catch-up, explicit skip, edited and deleted records never repeat', () => {
  const row = make()
  const today = '2027-03-31'
  const source = { transactions:[], recurringSchedules:[row] }
  const batch = dueBatch(row, [], today)
  assert.equal(needsReview(row,batch,today,true),true)
  const result = resolveBatch(source,row,today,[batch[0].date,today])
  assert.equal(result.transactions.length,2)
  assert.deepEqual(dueBatch(result.recurringSchedules[0],[],today),[])
  assert.equal(dueBatch(row,[{ ...result.transactions[0], date:'2027-02-01' }],today)[0].exists,true)
  assert.equal(resolveBatch(result,row,today,[]), null)
  assert.equal(writeStoredData({ ...result, openingBalance:0 }, { setItem(){ throw Error() } }).ok,false)
  assert.equal(source.recurringSchedules[0].processedThrough,null)
  assert.equal(source.transactions.length,0)
})
test('pause, resume, review large backlogs, manual matches and unavailable locks', () => {
  const row = make()
  const paused = { ...row, ...toggleSchedule(row,'2027-01-01') }
  assert.deepEqual(dueBatch(paused,[],'2027-03-31'),[])
  const active = { ...paused, ...toggleSchedule(paused,'2027-03-31') }
  const today = '2027-04-30'
  const batch = dueBatch(active,[],today)
  assert.deepEqual(batch.map(item => item.date),[today])
  assert.equal(needsReview(active,batch,today,true),false)
  assert.equal(needsReview(active,batch,today,false),true)
  assert.equal(needsReview(active,dueBatch(active,[{...row,date:today}],today),today,true),true)
  assert.equal(needsReview(active,dueBatch(active,[],'2029-04-30'),'2029-04-30',true),true)
  assert.equal(dueBatch(active,[],'9999-12-31').length,50)
})
