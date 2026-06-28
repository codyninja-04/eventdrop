// Date and price formatting helpers, fixed to the Singapore timezone so the
// digest email and the UI agree regardless of where the server runs.

const TZ = 'Asia/Singapore'

export function formatEventDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-SG', {
    timeZone: TZ,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

export function formatEventTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-SG', {
    timeZone: TZ,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

export function formatEventWhen(start: string, end?: string | null): string {
  const date = formatEventDate(start)
  const time = formatEventTime(start)
  if (!end) return `${date} · ${time}`
  // If the event ends on the same calendar day, show a time range.
  const sameDay = formatEventDate(start) === formatEventDate(end)
  if (sameDay) return `${date} · ${time} – ${formatEventTime(end)}`
  return `${date} ${time} → ${formatEventDate(end)} ${formatEventTime(end)}`
}

export function formatPrice(
  isFree: boolean,
  priceMin: number,
  priceMax: number | null
): string {
  if (isFree || (priceMin === 0 && !priceMax)) return 'Free'
  if (priceMax && priceMax !== priceMin) return `$${priceMin} – $${priceMax}`
  return `$${priceMin}`
}

export function isPast(iso: string): boolean {
  return new Date(iso).getTime() < Date.now()
}

// Relative day grouping label for list views ("Today", "Tomorrow", "Sat 5 Jul").
export function dayGroupLabel(iso: string): string {
  const now = new Date()
  const d = new Date(iso)
  const startOfDay = (x: Date) =>
    new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diffDays = Math.round((startOfDay(d) - startOfDay(now)) / 86_400_000)
  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Tomorrow'
  return formatEventDate(iso)
}
