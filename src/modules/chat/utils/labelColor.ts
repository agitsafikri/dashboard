// Preset swatch (Tailwind 500-an) untuk LabelColorPicker
export const presetColors = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308', '#22c55e', '#10b981',
  '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#64748b', '#111827',
] as const

const HEX6 = /^#?[0-9a-fA-F]{6}$/

export function isValidHex(raw: string): boolean {
  return !!raw && HEX6.test(raw.trim())
}

export function normalizeHex(raw: string): string {
  const t = (raw ?? '').trim()
  if (!HEX6.test(t)) throw new Error('Warna harus format #RRGGBB (6 digit heksadesimal)')
  return (t.startsWith('#') ? t : `#${t}`).toLowerCase()
}

/** Warna teks kontras (hitam/putih) untuk latar hex. */
export function textColorOn(hex: string): string {
  const h = (hex || '').replace('#', '')
  if (h.length < 6) return '#111827'
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  const lum = 0.299 * r + 0.587 * g + 0.114 * b
  return lum < 140 ? '#ffffff' : '#111827'
}
