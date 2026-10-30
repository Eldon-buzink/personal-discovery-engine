// The seeded person for /report/lab/findings, modelled on the owner's example
// (more energy with people). 5 weeks, Monday 2026-09-28 to Sunday 2026-11-01.
// Deterministic: the same days every time. Lab only.

import type { CheckDay, Tag } from '@/lib/known/findings'
import type { Position } from '@/lib/known/reviewRules'

export const START = Date.UTC(2026, 8, 28) // Monday
export const dateOf = (i: number) => new Date(START + i * 86_400_000).toISOString().slice(0, 10)
export const weekdayOf = (i: number) => ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i % 7]

// Which days were checked in and what was tagged (shared across traits: one daily check-in).
// p = people, a = time alone, w = work, r = rest, '' = no tag, '-' = no check-in.
const PLAN = [
  'p', 'a', 'pw', 'aw', '-', 'p', 'a',
  'pw', 'a', 'p', '-', 'aw', 'p', 'a',
  'w', 'pw', 'a', 'p', 'a', '-', 'r',
  'pw', 'a', 'aw', 'p', 'a', 'p', '-',
  'p', 'aw', '', 'pw', 'a', 'p', 'a',
]
const TAG: Record<string, Tag> = { p: 'people', a: 'alone', w: 'work', r: 'rest' }
const tagsOf = (s: string): Tag[] => s.split('').filter((c) => TAG[c]).map((c) => TAG[c])

/** Answers that lean with the context, plus a few days that don't, so it reads like real data. */
function trait(onPeople: Position, onAlone: Position, otherwise: Position, exceptions: Record<number, Position>): CheckDay[] {
  return PLAN.flatMap((s, i) => {
    if (s === '-') return []
    const tags = tagsOf(s)
    const position = exceptions[i] ?? (tags.includes('people') ? onPeople : tags.includes('alone') ? onAlone : otherwise)
    return [{ date: dateOf(i), position, tags }]
  })
}

export const NOTES: Record<string, Record<number, string>> = {
  Gregariousness: { 2: 'Lunch with the team, then a long call.', 8: 'Worked from home all day.', 29: 'Quiet day at home, too quiet.' },
  'Activity Level': { 9: 'Coffee with Sam got me going.', 16: 'Slow day on my own.' },
}

export interface SeedTrait { facet: string; name: string; report: Position; days: CheckDay[] }

export const PERSON: SeedTrait[] = [
  { facet: 'Gregariousness', name: 'Social', report: 'mid', days: trait('high', 'low', 'mid', { 5: 'mid', 18: 'mid', 26: 'mid' }) },
  { facet: 'Activity Level', name: 'Energized', report: 'high', days: trait('high', 'low', 'mid', { 0: 'mid', 12: 'mid', 22: 'mid', 33: 'mid' }) },
  { facet: 'Assertiveness', name: 'Take-charge', report: 'high', days: trait('mid', 'mid', 'mid', { 7: 'high', 15: 'high', 30: 'low', 31: 'high' }).map((d) => ({ ...d, tags: [] })) },
  { facet: 'Artistic Interests', name: 'Aesthetic', report: 'high', days: [{ date: dateOf(29), position: 'high', tags: [] }, { date: dateOf(32), position: 'mid', tags: [] }] },
]

/** The Emotional range case: a finding, but no experiment offer. */
export const ANXIETY: SeedTrait = { facet: 'Anxiety', name: 'Alert', report: 'mid', days: trait('mid', 'mid', 'mid', {}).map((d) => (d.tags.includes('work') ? { ...d, position: 'high' as Position } : d)) }

/** Days in [from, to) by index. */
export const inDays = (days: CheckDay[], from: number, to: number) => days.filter((d) => d.date >= dateOf(from) && d.date < dateOf(to))
