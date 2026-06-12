export function formatKmInt(km: number): string {
  return String(Math.round(km))
}

export function formatKmDecimal(km: number): string {
  return km.toFixed(1).replace('.', ',')
}

export function formatDurationHm(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  if (h <= 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h${m}m`
}
