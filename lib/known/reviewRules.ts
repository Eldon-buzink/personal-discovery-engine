/**
 * lib/known/reviewRules.ts
 *
 * The rules behind the weekly and monthly reviews (NEXT_PUBLIC_PRACTICE_DAILY).
 * Everything is computed from check-ins (a position low/mid/high per day,
 * an optional note, optional context tags) and the trait's own words. No
 * generated text. The copy only ever states what the days show: no praise,
 * no predictions, no causes, no scores, no verdicts.
 */

import { checkInOptionWord } from './checkInOptions'
import { WEEKLY_CHECKIN_FLOOR } from './practiceConfig'

export type Position = 'low' | 'mid' | 'high'
export const POSITIONS: Position[] = ['low', 'mid', 'high']

export interface Day { date: string; weekday: string; position: Position; note?: string | null; tags?: string[] }

/** A trait needs this many check-ins in a week to get a card in the weekly review. */
export const TRAIT_WEEK_MIN = WEEKLY_CHECKIN_FLOOR

/**
 * "Mostly X" only when X is more than half of the check-ins AND at least
 * twice the next position's count. 2 of 3 is mostly; 8 of 18 against 7 is not.
 */
export const MOSTLY_MIN_SHARE = 0.5
export const MOSTLY_MIN_RATIO = 2

/** A standout day: a day whose position differs from the week's single most common position. */
export const STANDOUT_RULE = 'differs-from-most-common' as const

/** "Tends to come with": a tag on at least this many days of a position, and on more than half of them. */
export const COOCCUR_MIN_DAYS = 3
export const COOCCUR_MIN_SHARE = 0.5

/** A sustained direction: the same most common position this many completed weeks in a row. */
export const SUSTAINED_MIN_WEEKS = 3

export function counts(days: { position: Position }[]): Record<Position, number> {
  const c: Record<Position, number> = { low: 0, mid: 0, high: 0 }
  for (const d of days) c[d.position]++
  return c
}

/** The single most common position, or null when two or more share the top count. */
export function mostCommon(days: { position: Position }[]): Position | null {
  const c = counts(days)
  const max = Math.max(c.low, c.mid, c.high)
  const top = POSITIONS.filter((p) => c[p] === max)
  return max > 0 && top.length === 1 ? top[0] : null
}

export function isMostly(days: { position: Position }[]): Position | null {
  const top = mostCommon(days)
  if (!top) return null
  const c = counts(days)
  const next = Math.max(...POSITIONS.filter((p) => p !== top).map((p) => c[p]))
  return c[top] > days.length * MOSTLY_MIN_SHARE && c[top] >= next * MOSTLY_MIN_RATIO ? top : null
}

export function standoutDays(days: Day[]): Day[] {
  const top = mostCommon(days)
  return top ? days.filter((d) => d.position !== top) : []
}

const join = (xs: string[]) => (xs.length <= 1 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
const word = (facet: string, p: Position) => checkInOptionWord(facet, p)

/** "Mostly Alert this week. Tuesday and Thursday were Watchful." or the mix in counts. */
export function weekResultLine(facet: string, days: Day[]): string {
  const c = counts(days)
  const mostly = isMostly(days)
  if (mostly) {
    const outs = standoutDays(days)
    const byPos = POSITIONS.filter((p) => p !== mostly && outs.some((d) => d.position === p))
      .map((p) => { const ds = outs.filter((d) => d.position === p).map((d) => d.weekday); return `${join(ds)} ${ds.length === 1 ? 'was' : 'were'} ${word(facet, p)}` })
    return `Mostly ${word(facet, mostly)} this week.${byPos.length ? ` ${join(byPos)}.` : ''}`
  }
  const parts = [...POSITIONS].sort((a, b) => c[b] - c[a]).filter((p) => c[p] > 0).map((p) => `${c[p]} ${word(facet, p)}`)
  return `A mix this week: ${join(parts)}.`
}

/** One neutral question about the standout days, or null when there are none. */
export function reflectionLine(facet: string, days: Day[]): string | null {
  const outs = standoutDays(days)
  if (!outs.length) return null
  const positions = POSITIONS.filter((p) => outs.some((d) => d.position === p))
  const lead = positions.length === 1
    ? `${join(outs.map((d) => d.weekday))} ${outs.length === 1 ? 'was your' : 'were your'} ${word(facet, positions[0])} ${outs.length === 1 ? 'day' : 'days'}.`
    : `${join(positions.map((p) => `${join(outs.filter((d) => d.position === p).map((d) => d.weekday))} was ${word(facet, p)}`))}.`
  return `${lead} What was different on ${outs.length === 1 ? 'that day' : 'those days'}?`
}

/** A plain count of tags on the standout days, only when every one of them shares the tag. */
export function standoutTagLine(days: Day[], tagLabel: (t: string) => string): string | null {
  const outs = standoutDays(days)
  if (!outs.length) return null
  const shared = (outs[0].tags ?? []).filter((t) => outs.every((d) => d.tags?.includes(t)))
  if (!shared.length) return null
  const lead = outs.length === 1 ? 'That day was' : outs.length === 2 ? 'Both of those days were' : 'All of those days were'
  return `${lead} tagged ${join(shared.map(tagLabel))}.`
}

/** "On 6 of 8 Watchful days you tagged work." Only when the minimum is met. */
export function cooccurrence(days: Day[], position: Position): { tag: string; withTag: number; total: number } | null {
  const ofPos = days.filter((d) => d.position === position)
  let best: { tag: string; withTag: number; total: number } | null = null
  const tags = Array.from(new Set(ofPos.flatMap((d) => d.tags ?? [])))
  for (const tag of tags) {
    const withTag = ofPos.filter((d) => d.tags?.includes(tag)).length
    if (withTag >= COOCCUR_MIN_DAYS && withTag > ofPos.length * COOCCUR_MIN_SHARE && (!best || withTag > best.withTag)) best = { tag, withTag, total: ofPos.length }
  }
  return best
}

/** Where a position sits against the report's, in plain words; null when there is no report result. */
export function relativeToReport(facet: string, now: Position, report: Position | null): string | null {
  if (!report) return null
  const r = word(facet, report)
  if (now === report) return `The same as your report (${r}).`
  if (report === 'mid') return `A step toward ${word(facet, now)} from your report (${r}).`
  if (now === 'mid') return `A step toward the middle from your report (${r}).`
  return `The other end from your report (${r}).`
}

/**
 * The same most common position for SUSTAINED_MIN_WEEKS or more completed
 * weeks in a row, counting back from the latest. Weeks below TRAIT_WEEK_MIN
 * check-ins break the run.
 */
export function sustained(weeks: { position: Position }[][]): { position: Position; weeks: number } | null {
  let run = 0
  let pos: Position | null = null
  for (let i = weeks.length - 1; i >= 0; i--) {
    const w = weeks[i]
    const top = w.length >= TRAIT_WEEK_MIN ? mostCommon(w) : null
    if (!top || (pos && top !== pos)) break
    pos = top
    run++
  }
  return pos && run >= SUSTAINED_MIN_WEEKS ? { position: pos, weeks: run } : null
}

export function sustainedLine(facet: string, s: { position: Position; weeks: number }): string {
  return `For the last ${s.weeks} weeks, your most common answer was ${word(facet, s.position)}.`
}
