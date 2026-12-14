import { inr } from '../../utils/currency.js'

export default function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return <div className="chart-tip">
    {label && <strong>{label}</strong>}
    {payload.map(item => <p key={item.name}>{item.name} <b>{inr(item.value)}</b></p>)}
  </div>
}
