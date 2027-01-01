// CAP-132: the holiday calendar — the days of each region's public holidays and wellness days, kept with the capacity
// settings. A region and month with days in it takes its holiday hours from here instead of the month Tasks, so each
// person loses only the days between their first and last day. Pure: no DOM, Git or network.
import type { Region, SharedTimeScope } from './capacity.ts'

export type HolidayType = 'holiday' | 'wellness'
// hours: absent = a full working day (Funded hours per day).
export interface CalendarDay { date: string; name: string; scope: SharedTimeScope; type: HolidayType; hours?: number }
export interface CountedDay extends CalendarDay { hours: number }
type CalendarSettings = { holidayCalendar?: CalendarDay[]; hoursPerDay: number }

const scopes = ['everyone', 'India', 'Netherlands', 'US']
export const maxCalendarDays = 1000
export const isCalendarDate = (value: unknown): value is string => { if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false; const date = new Date(`${value}T00:00:00Z`); return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value }
export const calendarKey = (day: Pick<CalendarDay, 'date' | 'scope' | 'type'>) => `${day.date}|${day.scope}|${day.type}`
export function normalizeHolidayCalendar(value: unknown): CalendarDay[] {
  if (!Array.isArray(value)) return []
  const days = new Map<string, CalendarDay>()
  for (const raw of value) {
    const { date, name, scope, type, hours } = (raw ?? {}) as Record<string, unknown>
    if (!isCalendarDate(date) || !scopes.includes(scope as string) || typeof name !== 'string' || !name.trim()) continue
    const day: CalendarDay = { date, name: name.trim().slice(0, 120), scope: scope as SharedTimeScope, type: type === 'wellness' ? type : 'holiday', ...(typeof hours === 'number' && hours >= 0 && hours <= 24 ? { hours } : {}) }
    days.set(calendarKey(day), day)
  }
  return [...days.values()].sort((a, b) => calendarKey(a) < calendarKey(b) ? -1 : 1).slice(0, maxCalendarDays)
}

export const isWeekend = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay() % 6 === 0
// The hours of these days, one per date (two on one date count once, the longer one); a weekend day takes nothing off and
// no day takes more than a working day.
export function countedDays(days: readonly CalendarDay[], hoursPerDay: number): CountedDay[] {
  const byDate = new Map<string, CountedDay>()
  for (const day of days) {
    const hours = isWeekend(day.date) ? 0 : Math.min(day.hours ?? hoursPerDay, hoursPerDay)
    if (hours > (byDate.get(day.date)?.hours ?? 0)) byDate.set(day.date, { ...day, hours })
  }
  return [...byDate.values()]
}
export const calendarMonth = (settings: CalendarSettings, month: string) => (settings.holidayCalendar ?? []).filter((day) => day.date.startsWith(month))
// The days that count for one person in a month: everyone's and their region's, from their first to their last day.
export const calendarDaysFor = (settings: CalendarSettings, month: string, region: Region | undefined, employed: { joinedOn?: string; leftOn?: string }) => countedDays(calendarMonth(settings, month).filter((day) => (day.scope === 'everyone' || day.scope === region) && !(employed.joinedOn && day.date < employed.joinedOn) && !(employed.leftOn && day.date > employed.leftOn)), settings.hoursPerDay)
// A holiday Task is a wellness Task when its title, one above it or the name of its mapping says so.
export const holidayTypeOf = (titles: readonly (string | undefined)[]): HolidayType => titles.some((title) => /\bwellness\b/i.test(title ?? '')) ? 'wellness' : 'holiday'
// Whether the calendar replaces the Tasks of this scope and type in the month (else the Tasks count as before, CAP-11).
export const calendarCovers = (settings: CalendarSettings, month: string, scope: SharedTimeScope, titles: readonly (string | undefined)[]) => calendarMonth(settings, month).some((day) => day.scope === scope && day.type === holidayTypeOf(titles))
