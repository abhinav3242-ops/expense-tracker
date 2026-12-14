const money = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2,
})
export function inr(paise) {
  if (!Number.isSafeInteger(paise)) return money.format(paise / 100)
  // Supply exact decimal digits so opening an edit form cannot round away a paise.
  const digits = String(Math.abs(paise)).padStart(3, '0')
  return money.format(`${paise < 0 ? '-' : ''}${digits.slice(0, -2)}.${digits.slice(-2)}`)
}
export const percent = ratio => ratio == null ? '—' : `${(ratio * 100).toFixed(1)}%`

// Join rupee and paise digits directly so decimal rounding cannot change a payment.
export function parseRupees(input) {
  const value = input.trim().replace(/^₹\s*/, '')
  if (!/^(?:\d+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.\d{1,2})?$/.test(value)) return null
  const [whole, fraction = ''] = value.replaceAll(',', '').split('.')
  const amount = Number(whole + fraction.padEnd(2, '0'))
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null
}
