import SummaryCards from '../components/dashboard/SummaryCards.jsx'
import RecentTransactions from '../components/dashboard/RecentTransactions.jsx'
import '../styles/dashboard.css'
import { MonthlyOverview, SpendingTrends } from '../components/charts/TimeCharts.jsx'
import CategoryDonutChart from '../components/charts/CategoryDonutChart.jsx'
import '../styles/charts.css'

import FinancialPlanning from '../components/dashboard/FinancialPlanning.jsx'

export default function DashboardView({ data, ...planning }) {
  return <>
    <SummaryCards data={data} />
    <div className="reports">
      <MonthlyOverview months={data.months} />
      <CategoryDonutChart rows={data.categories} total={data.current.expenses} />
      <RecentTransactions rows={data.recent} />
      <SpendingTrends rows={data.trend} />
    </div>
    <FinancialPlanning data={data} {...planning}/>
  </>
}
