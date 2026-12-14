import { useEffect, useState } from 'react'
import './styles/global.css'
import AppShell from './components/layout/AppShell.jsx'
import DashboardView from './views/DashboardView.jsx'
import { summarize } from './utils/finance.js'
import useCurrentDate from './hooks/useCurrentDate.js'
import useFinancialData from './hooks/useFinancialData.js'
import TransactionsView from './views/TransactionsView.jsx'
import { primary } from './config/navigation.js'
import './styles/shared.css'

import BudgetsView from './views/BudgetsView.jsx'
import RecurringView from './views/RecurringView.jsx'
import useRecurring from './hooks/useRecurring.js'
import SavingsGoalsView from './views/SavingsGoalsView.jsx'
import AnalyticsView from './views/AnalyticsView.jsx'

const views = { dashboard: DashboardView, transactions: TransactionsView, budgets: BudgetsView, recurring: RecurringView, goals: SavingsGoalsView, analytics: AnalyticsView }

const routeFromHash = () => window.location.hash.slice(1) || 'dashboard'

export default function App() {
  const [route, setRoute] = useState(routeFromHash)
  const [title,,page] = primary.find(item => item[2] === route) ?? primary[0]
  const View = views[page]
  const data = useFinancialData()
  const today = useCurrentDate()
  const recurring = useRecurring(data, today)
  useEffect(() => {
    const update = () => setRoute(routeFromHash())
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  useEffect(() => {
    document.title = `${title} | Expense Tracker`
    const target = document.getElementById(route) ?? document.querySelector('main')
    target.focus({ preventScroll: true })
    target.scrollIntoView({ behavior: 'instant' })
  }, [route, title])
  const periodKey = data.isSample ? undefined : today.slice(0, 7)
  const summary = summarize(data.transactions, data.openingBalance, { periodKey })
  return <AppShell
    title={title}
    activePage={page}
    period={summary.period}
    isSample={data.isSample}
    onStartTracking={async () => {
      if (window.confirm('Start tracking with ₹0 and an empty history in this browser? Sample records will be hidden.') && (await data.startTracking()).ok) window.location.hash = 'transactions'
    }}
    storageError={data.storageError}
  >
    {recurring.notice && <p role="status" className="success-notice">{recurring.notice} <button aria-label="Dismiss recurring notice" onClick={recurring.dismiss}>×</button></p>}
    {recurring.pending && page !== 'recurring' && <p className="sample-notice"><a href="#recurring">Review due recurring transactions</a></p>}
    <View key={data.mode} {...data} data={summary} today={data.isSample ? '2026-06-30' : today} />
  </AppShell>
}
