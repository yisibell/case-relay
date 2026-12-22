const dateTime = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})
export function formatTime(value?: string) {
  if (
    !value ||
    !Number.isFinite(Date.parse(value)) ||
    !/(Z|[+-]\d\d:?\d\d)$/i.test(value)
  )
    return value
  return dateTime.format(new Date(value))
}
