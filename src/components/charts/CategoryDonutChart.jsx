import { Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { categories } from '../../data/categories.js'
import { inr, percent } from '../../utils/currency.js'
import ChartTooltip from './ChartTooltip.jsx'

export default function CategoryDonutChart({ rows, total }) {
  const slices = rows.map(row => ({ ...row, fill: (categories[row.name] ?? categories.Other).color }))
  return <section id="categories" tabIndex={-1} className="panel">
    <h2>Spending by category</h2>
    {!total ? <p>No spending in this period</p> : <div className="breakdown">
      <div className="donut">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart aria-label="Share of expenses by category">
            <Pie data={slices} dataKey="amount" nameKey="name" innerRadius="68%" outerRadius="96%" paddingAngle={2} startAngle={90} endAngle={-270} cornerRadius={3} stroke="none" isAnimationActive={false} />
            <Tooltip content={<ChartTooltip />} isAnimationActive={false} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-label">Total spent<strong>{inr(total)}</strong></div>
      </div>
      <ul>{slices.map(slice => <li key={slice.name} style={{ '--dot': slice.fill }}>
        {slice.name}<b>{percent(slice.amount / total)}</b><span className="sr-only">{inr(slice.amount)}</span>
      </li>)}</ul>
    </div>}
  </section>
}
