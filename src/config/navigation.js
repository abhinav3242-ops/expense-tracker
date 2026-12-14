import { ArrowLeftRight, ChartNoAxesCombined, ChartPie, History, Target, Wallet, ChartColumn, LayoutDashboard, Repeat } from 'lucide-react'

export const primary = [
  ['Dashboard', LayoutDashboard, 'dashboard'],
  ['Transactions', ArrowLeftRight, 'transactions'],
  ['Budgets', Wallet, 'budgets'],
  ['Recurring', Repeat, 'recurring'],
  ['Savings goals', Target, 'goals'],
  ['Analytics', ChartNoAxesCombined, 'analytics'],
]

export const shortcuts = [
  ['Monthly overview', ChartColumn, 'overview'],
  ['View categories', ChartPie, 'categories'],
  ['Recent activity', History, 'recent'],
  ['Spending trends', ChartNoAxesCombined, 'trends'],
]
