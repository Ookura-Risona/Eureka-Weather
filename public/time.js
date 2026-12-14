export function formatLocalTime(date, showSeconds) {
  const parts = [date.getHours(), date.getMinutes()]
  if (showSeconds) parts.push(date.getSeconds())
  return parts.map(n => String(n).padStart(2, '0')).join(':')
}
