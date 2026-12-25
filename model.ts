export type Contact = { date: string; note: string }
export type Person = { id: string; name: string; met: string; tags: string[]; birthday: string; notes: string; lastContact: Contact[]; cadence: number }
export const KEY = 'circle:v1'
const millisecondsPerDay = 86_400_000
const leap = (year: number) => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
const monthDays = (month: number, year: number) => [31, leap(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 0
export const dateKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
export function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  return year >= 1000 && day >= 1 && day <= monthDays(month, year)
}
export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / millisecondsPerDay)
}
export const prettyDate = (value: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) => new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(new Date(value))
export function nextBirthday(birthday: string, today: string) {
  const [, month, day] = birthday.split('-').map(Number)
  let year = Number(today.slice(0, 4))
  const make = () => `${year}-${String(month).padStart(2, '0')}-${String(Math.min(day, monthDays(month, year))).padStart(2, '0')}`
  if (make() < today) year++
  return make()
}
export const latest = (person: Person) => person.lastContact.reduce((date, entry) => entry.date > date ? entry.date : date, '')
export const due = (person: Person, today: string) => Boolean(person.cadence && (!latest(person) || daysBetween(latest(person), today) >= person.cadence))
export function lastText(person: Person, today: string) {
  const date = latest(person)
  if (!date) return 'No conversations logged'
  const days = daysBetween(date, today)
  if (days < 0) return `Last contact: ${prettyDate(date)}`
  if (!days) return 'Talked today'
  if (days === 1) return 'Talked yesterday'
  if (days < 7) return `Talked ${days} days ago`
  const weeks = Math.floor(days / 7)
  return `Talked ${weeks} ${weeks === 1 ? 'week' : 'weeks'} ago`
}
export function normaliseTags(input: string[]) {
  const tags = new Map<string, string>()
  for (const item of input) {
    const tag = item.trim().slice(0, 30)
    if (tag && !tags.has(tag.toLowerCase())) tags.set(tag.toLowerCase(), tag)
  }
  return [...tags.values()].slice(0, 20)
}
export function filterPeople(people: Person[], query: string, tag: string) {
  const term = query.trim().toLowerCase()
  return people.filter(p => (!tag || p.tags.some(t => t.toLowerCase() === tag)) && [p.name, p.met, p.notes, ...p.tags].some(field => field.toLowerCase().includes(term)))
}
function record(value: unknown): value is Record<string, unknown> { return Boolean(value && typeof value === 'object' && !Array.isArray(value)) }
export function parseBackup(raw: string): Person[] {
  if (raw.length > 5_000_000) throw Error('This backup is too large to read.')
  let data: unknown
  try { data = JSON.parse(raw) } catch { throw Error('This file is not valid JSON.') }
  if (!record(data) || data.format !== 'circle' || data.version !== 1 || !Array.isArray(data.people)) throw Error('This is not a supported Circle backup.')
  const ids = new Set<string>()
  return data.people.map(entry => {
    if (!record(entry)) throw Error('A person in this backup is invalid.')
    const { id, name, met, notes, birthday, tags, lastContact, cadence } = entry
    if (typeof id !== 'string' || !id || ids.has(id) || typeof name !== 'string' || !name.trim() || typeof met !== 'string' || typeof notes !== 'string' || (birthday !== '' && !isDate(birthday)) || !Array.isArray(tags) || !tags.every(t => typeof t === 'string') || !Array.isArray(lastContact) || ![0, 7, 14, 30, 60, 90].includes(cadence as number)) throw Error('A person in this backup is invalid.')
    const log = lastContact.map(value => {
      if (!record(value) || !isDate(value.date) || typeof value.note !== 'string') throw Error('A contact log in this backup is invalid.')
      return { date: value.date, note: value.note }
    })
    ids.add(id)
    return { id, name: name.trim(), met, notes, birthday, tags: normaliseTags(tags), lastContact: log, cadence: cadence as number }
  })
}
export const encode = (people: Person[]) => JSON.stringify({ format: 'circle', version: 1, people }, null, 2)
