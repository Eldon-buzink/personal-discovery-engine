// The demo person for /report/lab/loop: 13 weeks, Monday 2026-08-03 to
// Sunday 2026-11-01. Activity Level with People and Time alone tags,
// Self-Discipline with Work and Rest tags, Orderliness with too few days,
// Anxiety (excluded from experiments). Deterministic. Lab only.

import type { CheckDay, Tag } from '@/lib/known/findings'
import type { Position } from '@/lib/known/reviewRules'

const START = Date.UTC(2026, 7, 3) // Monday
export const dateOf = (i: number) => new Date(START + i * 86_400_000).toISOString().slice(0, 10)
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const DAYS = 91
export const LAST_WEEK = 84 // Monday 2026-10-26
export const MONTH = 63 // Monday 2026-10-05, the last 4 weeks

// Tags by weekday (the same daily check-in for every trait).
const TAGS: Tag[][] = [['work'], ['people', 'work'], ['work'], ['alone', 'work'], ['work'], ['people', 'rest'], ['alone', 'rest']]

// Activity Level: the first weeks mostly Energized; later People days stay Energized
// and Time alone days drop to Active or Measured.
function activity(i: number): Position {
  const wd = i % 7
  if (i < 28) return wd === 3 ? 'mid' : 'high'
  if (i === MONTH + 5) return 'mid' // a People day that wasn't Energized
  if (i === MONTH + 13) return 'high' // a Time alone day that was
  if (wd === 1 || wd === 5) return 'high' // People days
  if (wd === 6) return i % 14 === 6 ? 'low' : 'mid' // Sunday, time alone
  return 'mid'
}
// Self-Discipline: steady most days; Fridays slip (3 of the last 4), and the
// busiest days (Tuesday and Saturday, with people) are the ones they push through.
function selfDiscipline(i: number): Position {
  const wd = i % 7
  if (wd === 4 && i !== MONTH + 18) return 'low'
  if ((wd === 1 || wd === 5) && i !== MONTH + 12) return 'high'
  return 'mid'
}
const ANXIETY = (i: number): Position => (i % 7 < 5 ? 'high' : 'mid')

function build(pos: (i: number) => Position, opts: { notes?: Record<number, string>; skip?: (i: number) => boolean } = {}): CheckDay[] {
  const out: CheckDay[] = []
  for (let i = 0; i < DAYS; i++) {
    if (opts.skip?.(i)) continue
    out.push({ date: dateOf(i), position: pos(i), tags: TAGS[i % 7], note: opts.notes?.[i] ?? null })
  }
  return out
}

export interface DemoTrait { facet: string; name: string; report: Position; days: CheckDay[]; order: number }

export const ACTIVITY: DemoTrait = {
  facet: 'Activity Level', name: 'Energized', report: 'high', order: 0,
  days: build((i) => (i === LAST_WEEK + 6 ? 'low' : activity(i)), {
    notes: { [LAST_WEEK + 1]: 'Lunch with the team got me going.', [LAST_WEEK + 5]: 'Long walk with Sam in the afternoon.', [LAST_WEEK + 6]: 'Stayed home and slept in.' },
  }),
}
export const SELF_DISC: DemoTrait = {
  facet: 'Self-Discipline', name: 'Steady', report: 'mid', order: 1,
  days: build(selfDiscipline, { notes: { [MONTH + 4]: 'Long week, ran out of steam.', [MONTH + 11]: 'Tired by the end of the week.', [LAST_WEEK + 4]: 'Skipped the run, too tired.', [LAST_WEEK + 1]: 'Got through the whole list before lunch.' } }),
}
export const ORDERLINESS: DemoTrait = {
  facet: 'Orderliness', name: 'Organized', report: 'mid', order: 2,
  days: build(() => 'mid', { skip: (i) => i >= LAST_WEEK && !(i === LAST_WEEK + 1 || i === LAST_WEEK + 4) }),
}
export const ANXIOUS: DemoTrait = { facet: 'Anxiety', name: 'Alert', report: 'mid', order: 3, days: build(ANXIETY) }

export const PERSON: DemoTrait[] = [ACTIVITY, SELF_DISC, ORDERLINESS]

export const between = (ds: CheckDay[], from: number, to: number) => ds.filter((d) => d.date >= dateOf(from) && d.date < dateOf(to))
export const weekdayOfDate = (date: string) => WEEKDAYS[(Math.round((Date.parse(`${date}T00:00:00Z`) - START) / 86_400_000)) % 7]
export const untagged = (ds: CheckDay[]): CheckDay[] => ds.map((d) => ({ ...d, tags: [] }))

/** The user's own noticed lines (user_learnings), most recent first. */
export const NOTICED = [
  { week: 'Oct 19 – Oct 25', text: 'I have more energy on days I see people.' },
  { week: 'Oct 12 – Oct 18', text: 'Working from home all day wears me out.' },
  { week: 'Oct 5 – Oct 11', text: 'Nothing new' },
]
export const NOTICED_QUARTER = [...NOTICED, { week: 'Sep 7 – Sep 13', text: 'Mornings are when I get going.' }]

/** The screens of the review loop board (/report/lab/loop/view?s=). */
export const VIEWS = ['week-a', 'week-b', 'week-untagged', 'week-more', 'month-finding', 'month-nofinding', 'month-experiment', 'month-excluded', 'quarter'] as const
export type ViewId = (typeof VIEWS)[number]
