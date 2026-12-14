export const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`

export function changeRecord(rows, original, fields) {
  if (original && !rows.includes(original)) return null
  if (!fields) return rows.filter(row => row !== original)
  const updatedAt = new Date().toISOString()
  if (!original) return [...rows, { ...fields, id: newId(), createdAt: updatedAt, updatedAt }]
  return rows.map(row => row === original ? { ...row, ...fields, updatedAt } : row)
}

export const stale = { ok: false, reason: 'Records changed. Reopen the latest record before saving.' }
