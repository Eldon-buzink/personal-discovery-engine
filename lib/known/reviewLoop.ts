/**
 * lib/known/reviewLoop.ts
 *
 * The sentences of the review loop (NEXT_PUBLIC_REVIEW_FINDINGS): week for
 * noticing, month for learning and trying, quarter for deciding. Computed
 * from check-ins and the trait's own words only. Never a cause, praise,
 * prediction, score or verdict. The report's word is never used as a noun
 * ("Social check-ins"); we say "you answered X on n of m days".
 */

import { checkInOptionWord } from './checkInOptions'
import { SUSTAINED_MIN_WEEKS, TRAIT_WEEK_MIN, counts, mostCommon, type Position } from './reviewRules'
import type { CheckDay, Finding, Tag } from './findings'

export const ORDER: Position[] = ['low', 'mid', 'high']
const w = (facet: string, p: Position) => checkInOptionWord(facet, p)
const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

export const TAG_WORD: Record<Tag, string> = { people: 'People', alone: 'Time alone', work: 'Work', rest: 'Rest', other: 'Something else' }

// ── Week ──────────────────────────────────────────────────────────────────────

/** The answers used, most days first; ties low to high. */
export function rangeOf(ds: { position: Position }[]): { position: Position; days: number }[] {
  const c = counts(ds)
  return [...ORDER].sort((a, b) => c[b] - c[a]).filter((p) => c[p] > 0).map((p) => ({ position: p, days: c[p] }))
}

/** "You weren't one thing this week: Active on 4 days, Energized on 2, Measured on 1." or "Every check-in this week was Active." */
export function rangeSentence(facet: string, ds: { position: Position }[], period: 'this week' | 'this month' = 'this week'): string {
  const r = rangeOf(ds)
  if (r.length === 1) return `Every check-in ${period} was ${w(facet, r[0].position)}.`
  const [first, ...rest] = r
  return `You weren't one thing ${period}: ${[`${w(facet, first.position)} on ${days(first.days)}`, ...rest.map((x) => `${w(facet, x.position)} on ${x.days}`)].join(', ')}.`
}

/**
 * Where the period sat next to the report, in plain words, from the single
 * most common answer. Matched; one step toward the end word in that
 * direction; or the other end. With no single most common answer, it says so.
 */
export function directionSentence(facet: string, ds: { position: Position }[], report: Position | null, period: 'This week' | 'This month' | 'This quarter' = 'This week'): string | null {
  if (!report) return null
  const lead = `Your report found ${w(facet, report)}.`
  const top = mostCommon(ds)
  if (!top) return `${lead} ${period} had no single most common answer.`
  const d = ORDER.indexOf(top) - ORDER.indexOf(report)
  if (d === 0) return `${lead} ${period} matched it.`
  if (Math.abs(d) === 1) return `${lead} ${period} was one step toward ${w(facet, d < 0 ? 'low' : 'high')}.`
  return `${lead} ${period} was at the other end, ${w(facet, top)}.`
}

/** How far the most common answer sits from the report (0, 1, 2); 0 when unknown or tied. */
export function distanceFromReport(ds: { position: Position }[], report: Position | null): number {
  const top = mostCommon(ds)
  return report && top ? Math.abs(ORDER.indexOf(top) - ORDER.indexOf(report)) : 0
}

export interface TraitWeek { facet: string; report: Position | null; days: CheckDay[]; order: number }

/**
 * The week's hero trait: the biggest distance from the report, then the
 * widest range of answers, then the most check-in days, then practice order.
 * Only traits with at least TRAIT_WEEK_MIN check-in days count.
 */
export function heroTrait(traits: TraitWeek[]): TraitWeek | null {
  const shown = traits.filter((t) => t.days.length >= TRAIT_WEEK_MIN)
  return [...shown].sort((a, b) =>
    distanceFromReport(b.days, b.report) - distanceFromReport(a.days, a.report)
    || rangeOf(b.days).length - rangeOf(a.days).length
    || b.days.length - a.days.length
    || a.order - b.order)[0] ?? null
}

/** The two ends of the week's range (lowest and highest answer used), or null with one answer. */
export function rangeEnds(ds: CheckDay[]): { low: Position; high: Position } | null {
  const used = ORDER.filter((p) => ds.some((d) => d.position === p))
  return used.length >= 2 ? { low: used[0], high: used[used.length - 1] } : null
}

/**
 * A plain fact about a less common answer (any answer other than the week's
 * single most common one): only when it has at least 2 days and every one of
 * them carries the same tag. With several, the one with the most days, then
 * low to high. "Both of your Energized days were tagged People."
 */
export function endCoincidence(facet: string, ds: CheckDay[]): string | null {
  const top = mostCommon(ds)
  if (!top) return null
  const candidates = ORDER.filter((p) => p !== top).map((p) => {
    const onIt = ds.filter((d) => d.position === p)
    const shared = onIt.length >= 2 ? (['people', 'alone', 'work', 'rest'] as Tag[]).find((t) => onIt.every((d) => d.tags.includes(t))) : undefined
    return { p, n: onIt.length, shared }
  }).filter((x) => x.shared).sort((a, b) => b.n - a.n)
  const best = candidates[0]
  if (!best) return null
  const lead = best.n === 2 ? 'Both of your' : `All ${best.n} of your`
  return `${lead} ${w(facet, best.p)} days were tagged ${TAG_WORD[best.shared!]}.`
}

/** The system reminder for traits under the weekly minimum. */
export function underMinimumLine(n: number): string | null {
  if (n === 0) return null
  return `A trait shows here once it has check-ins on ${TRAIT_WEEK_MIN} days of the week.`
}

/**
 * The quiet capture line: only when fewer than half of the days so far carry
 * a tag the month review can compare ("Something else" doesn't count). Someone
 * who tags most days never sees it, even early in a month.
 */
export function captureLine(monthSoFar: CheckDay[]): string | null {
  if (monthSoFar.length === 0) return null
  const tagged = monthSoFar.filter((d) => d.tags.some((t) => t !== 'other')).length
  return tagged < monthSoFar.length / 2 ? 'Tag a few more days and your month review can compare them.' : null
}

// ── Month ─────────────────────────────────────────────────────────────────────

/** "On People days you answered Energized on 9 of 10 days. On Time alone days, on 1 of 9." */
export function findingSentence(facet: string, f: Finding): string {
  const a = f.a === 'others' ? 'On other days' : `On ${TAG_WORD[f.a]} days`
  const b = f.b === 'others' ? 'On other days' : `On ${TAG_WORD[f.b]} days`
  return `${a} you answered ${w(facet, f.answer)} on ${f.aCount} of ${f.aTotal} days. ${b}, on ${f.bCount} of ${f.bTotal}.`
}

/** No finding: does the month fit the report? Counts first, then the direction. */
export function fitSentence(facet: string, month: { position: Position }[], report: Position | null): string {
  if (!report) return rangeSentence(facet, month, 'this month')
  const n = month.filter((d) => d.position === report).length
  return `You answered ${w(facet, report)}, the word from your report, on ${n} of ${month.length} days.`
}

export const MISSING_FOR_FINDING = 'A comparison needs at least 3 days with a tag and 3 without, and a clear difference. That usually takes a few weeks of tagged days.'

/** "Week by week: Active, Energized, Active, Active." One word per week; "too few" or "mixed" when there isn't one. */
export function movedLine(facet: string, weeks: { position: Position }[][]): string {
  const parts = weeks.map((wk) => (wk.length < TRAIT_WEEK_MIN ? 'too few' : mostCommon(wk) ? w(facet, mostCommon(wk)!) : 'mixed'))
  return `Week by week: ${parts.join(', ')}.`
}

/**
 * Only when the same answer came up most in each of the last
 * SUSTAINED_MIN_WEEKS weeks or more and it differs from the report.
 * "Active came up most in each of the last 4 weeks. Your report found Energized."
 */
export function sustainedLine(facet: string, weeks: { position: Position }[][], report: Position | null): string | null {
  const tops = weeks.map((wk) => (wk.length >= TRAIT_WEEK_MIN ? mostCommon(wk) : null))
  const last = tops[tops.length - 1]
  if (!last || !report || last === report) return null
  let run = 0
  for (let i = tops.length - 1; i >= 0 && tops[i] === last; i--) run++
  return run >= SUSTAINED_MIN_WEEKS ? `${w(facet, last)} came up most in each of the last ${run} weeks. Your report found ${w(facet, report)}.` : null
}

/** "On the 3 days you did it, 3 were Energized. On the 4 days you did not, 1 was." */
export function experimentLine(facet: string, answer: Position, did: Position[], didNot: Position[]): string {
  const n = (xs: Position[]) => xs.filter((p) => p === answer).length
  const verb = (k: number) => (k === 1 ? 'was' : 'were')
  return `On the ${days(did.length)} you did it, ${n(did)} ${verb(n(did))} ${w(facet, answer)}. On the ${days(didNot.length)} you did not, ${n(didNot)} ${verb(n(didNot))}.`
}

// ── Quarter ───────────────────────────────────────────────────────────────────

export function quarterFitSentence(facet: string, quarter: { position: Position }[], report: Position | null): string {
  const top = mostCommon(quarter)
  if (!top) return 'No single answer came up most this quarter.'
  if (!report) return `${w(facet, top)} came up most this quarter.`
  return top === report ? `Your quarter fits your report: ${w(facet, top)} came up most.` : `Your report found ${w(facet, report)}. This quarter, ${w(facet, top)} came up most.`
}

export function changeSentence(facet: string, first4: { position: Position }[], last4: { position: Position }[]): string {
  const a = mostCommon(first4), b = mostCommon(last4)
  if (!a || !b) return 'There is no single most common answer to compare at the start or the end.'
  return a === b ? `${w(facet, a)} came up most at the start and at the end.` : `In your first 4 weeks, ${w(facet, a)} came up most. In your last 4 weeks, ${w(facet, b)}.`
}
