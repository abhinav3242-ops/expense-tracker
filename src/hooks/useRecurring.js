import { useEffect, useState } from 'react'
import { dueBatch, needsReview, resolveBatch } from '../utils/recurring.js'

export default function useRecurring(data, today) {
  const [notice, notify] = useState('')
  const due = data.isSample || data.locked ? [] : data.recurringSchedules.map(row => ({ row,
    batch: dueBatch(row, data.transactions, today) })).filter(item => item.batch.length)
  const automatic = due.find(({ row, batch }) => !needsReview(row, batch, today, navigator.locks))
  useEffect(() => {
    if (!automatic || data.storageError) return
    // Cancel the development remount and coalesce any changes before committing.
    const timer = setTimeout(async () => {
      const { row, batch } = automatic
      const changes = resolveBatch(data, row, today, batch.map(item => item.date))
      const result = await data.saveChanges(changes)
      if (result.ok) notify(`${row.name} · ${changes.transactions.length - data.transactions.length} recurring entries added.`)
      else if (!result.reason.includes('another tab')) notify(result.reason)
    }, 100)
    return () => clearTimeout(timer)
  }, [automatic, data, today])
  return { pending: due.some(({row,batch}) => needsReview(row,batch,today,navigator.locks)) || Boolean(due.length && data.storageError),
    notice: data.isSample ? '' : notice, dismiss: () => notify('') }
}
