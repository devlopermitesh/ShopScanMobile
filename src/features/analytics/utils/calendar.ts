const dayMs = 86_400_000;
const calendarLabel = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});
const fullCalendarLabel = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

export function calendarDate(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

export function calendarKey(date: Date) {
  return [
    String(date.getUTCFullYear()).padStart(4, '0'),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    String(date.getUTCDate()).padStart(2, '0'),
  ].join('-');
}

export function addCalendarDays(value: string, days: number) {
  return calendarKey(new Date(calendarDate(value).getTime() + days * dayMs));
}

export function calendarDays(from: string, to: string) {
  return (calendarDate(to).getTime() - calendarDate(from).getTime()) / dayMs;
}

export function formatCalendarDate(date: string, full = false) {
  return (full ? fullCalendarLabel : calendarLabel).format(calendarDate(date));
}

export function todayInTimezone(timeZone: string, now = new Date()) {
  let parts: Intl.DateTimeFormatPart[];
  const formatter = (zone: string) =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  try {
    parts = formatter(timeZone).formatToParts(now);
  } catch (error) {
    if (!(error instanceof RangeError)) {
      throw error;
    }
    parts = formatter('UTC').formatToParts(now);
  }
  return ['year', 'month', 'day']
    .map(type => parts.find(part => part.type === type)?.value)
    .join('-');
}
