/**
 * lib/known/reviewText.ts
 *
 * The sentences of the text-first weekly and monthly reviews
 * (NEXT_PUBLIC_PRACTICE_DAILY), built only from counts and compared against
 * the report's position for each trait. Never assumes a direction: a
 * trait "moved" only when its mostly-answer (reviewRules.isMostly) differs
 * from the report, and it says which way in plain words.
 */

import { checkInOptionWord } from './checkInOptions'
import {
  COOCCUR_MIN_DAYS, POSITIONS, TRAIT_WEEK_MIN, cooccurrence, counts, isMostly, mostCommon, standoutDays, standoutTagLine, sustained,
  type Day, type Position,
} from './reviewRules'

export interface TraitWeek {
  facet: string
  /** The person's own word for the trait (the report's word). */
  name: string
  /** The report's position, or null when it isn't known. */
  report: Position | null
  days: Day[]
}

const join = (xs: string[]) => (xs.length <= 1 ? xs[0] ?? '' : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
const w = (facet: string, p: Position) => checkInOptionWord(facet, p)

/** "3 Alert and 2 Watchful", most first; ties keep low-mid-high order. */
export function mixList(facet: string, days: { position: Position }[]): string {
  const c = counts(days)
  return join([...POSITIONS].sort((a, b) => c[b] - c[a]).filter((p) => c[p] > 0).map((p) => `${c[p]} ${w(facet, p)}`))
}

/** One sentence: how a trait's week compared with its report position. */
export function weekComparison(t: TraitWeek): string {
  const now = isMostly(t.days)
  if (!now) {
    const even = mostCommon(t.days) === null
    return `${t.name} was ${even ? 'an even mix' : 'a mix'}: ${mixList(t.facet, t.days)}.`
  }
  if (!t.report) return `${t.name} was mostly ${w(t.facet, now)}.`
  if (now === t.report) return `${t.name} stayed as your report found.`
  if (t.report === 'mid') return `${t.name} moved a step toward ${w(t.facet, now)}.`
  if (now === 'mid') return `${t.name} moved a step toward the middle, mostly ${w(t.facet, now)}.`
  return `${t.name} was mostly ${w(t.facet, now)}, the other end from your report.`
}

/** The reminder about the system for traits under the weekly minimum. */
export function underMinimumLine(names: string[]): string | null {
  if (!names.length) return null
  return `${join(names)} ${names.length === 1 ? 'needs' : 'need'} ${TRAIT_WEEK_MIN} check-in days in a week to show here.`
}

/**
 * The single most notable trait: the one with the most standout days; on a
 * tie, the one whose standout days carry more tags or notes; then the order
 * given.
 */
export function mostNotable(traits: TraitWeek[]): TraitWeek | null {
  const score = (t: TraitWeek) => {
    const outs = standoutDays(t.days)
    return outs.length * 100 + outs.filter((d) => d.tags?.length || d.note).length
  }
  return traits.filter((t) => standoutDays(t.days).length > 0).reduce<TraitWeek | null>((best, t) => (!best || score(t) > score(best) ? t : best), null)
}

/** "For Alert, Tuesday and Thursday were Watchful." Standout days grouped by position. */
export function standoutSentence(t: TraitWeek): string | null {
  const outs = standoutDays(t.days)
  if (!outs.length) return null
  const parts = POSITIONS.filter((p) => outs.some((d) => d.position === p)).map((p) => {
    const ds = outs.filter((d) => d.position === p).map((d) => d.weekday)
    return `${join(ds)} ${ds.length === 1 ? 'was' : 'were'} ${w(t.facet, p)}`
  })
  return `For ${t.name}, ${join(parts)}.`
}

export function reflectionQuestion(t: TraitWeek): string {
  return standoutDays(t.days).length === 1 ? 'What was different on that day?' : 'What was different on those days?'
}

export interface WeekSummary {
  comparisons: string[]
  reminder: string | null
  notable: { trait: TraitWeek; sentence: string; tagLine: string | null; notes: Day[]; question: string } | null
  /** Other traits with standout days, for the "More" control. */
  more: { trait: TraitWeek; sentence: string; tagLine: string | null; notes: Day[] }[]
}

export function weekSummary(traits: TraitWeek[], tagLabel: (t: string) => string): WeekSummary {
  const shown = traits.filter((t) => t.days.length >= TRAIT_WEEK_MIN)
  const under = traits.filter((t) => t.days.length < TRAIT_WEEK_MIN).map((t) => t.name)
  const top = mostNotable(shown)
  const detail = (t: TraitWeek) => ({ trait: t, sentence: standoutSentence(t)!, tagLine: standoutTagLine(t.days, tagLabel), notes: standoutDays(t.days).filter((d) => d.note) })
  return {
    comparisons: shown.map(weekComparison),
    reminder: underMinimumLine(under),
    notable: top ? { ...detail(top), question: reflectionQuestion(top) } : null,
    more: shown.filter((t) => t !== top && standoutDays(t.days).length > 0).map(detail),
  }
}

/** The words visible before any "More" or "Each day" control, without the question. */
export function visibleWords(s: WeekSummary): number {
  const text = [...s.comparisons, s.reminder ?? '', s.notable?.sentence ?? '', s.notable?.tagLine ?? '', ...(s.notable?.notes.map((d) => `${d.weekday} ${d.note}`) ?? [])].join(' ')
  return text.split(/\s+/).filter(Boolean).length
}

// ── Monthly ──────────────────────────────────────────────────────────────────

/** "13 of 22 check-ins were Alert, 9 were Watchful. Your report found Alert." */
export function monthCountsSentence(facet: string, days: { position: Position }[], report: Position | null): string {
  const c = counts(days)
  const order = [...POSITIONS].sort((a, b) => c[b] - c[a]).filter((p) => c[p] > 0)
  if (!order.length) return 'No check-ins for this trait in these 4 weeks.'
  const [first, ...rest] = order
  const tail = rest.map((p) => `${c[p]} ${c[p] === 1 ? 'was' : 'were'} ${w(facet, p)}`)
  const lead = `${c[first]} of ${days.length} check-ins ${c[first] === 1 ? 'was' : 'were'} ${w(facet, first)}`
  const body = tail.length ? `${lead}, ${join(tail)}.` : `${lead}.`
  return report ? `${body} Your report found ${w(facet, report)}.` : body
}

/** "Week by week: Alert, Watchful, an even mix, too few check-ins." */
export function weekByWeekLine(facet: string, weeks: { position: Position }[][]): string {
  if (weeks.every((wk) => wk.length < TRAIT_WEEK_MIN)) return `Week by week shows once a week has ${TRAIT_WEEK_MIN} check-in days.`
  const parts = weeks.map((wk) => {
    if (wk.length < TRAIT_WEEK_MIN) return 'too few check-ins'
    const top = mostCommon(wk)
    return top ? w(facet, top) : 'an even mix'
  })
  return `Week by week: ${parts.join(', ')}.`
}

/** "Watchful tends to come with work: on 6 of 9 Watchful days you tagged work." for each position that passes the rule. */
export function cooccurrenceLines(facet: string, days: Day[], tagLabel: (t: string) => string): string[] {
  return POSITIONS.flatMap((p) => {
    const c = cooccurrence(days, p)
    if (!c) return []
    const word = w(facet, p), tag = tagLabel(c.tag)
    return [`${word} tends to come with ${tag}: on ${c.withTag} of ${c.total} ${word} days you tagged ${tag}.`]
  })
}
export { COOCCUR_MIN_DAYS }

/** "For the last 3 weeks, your most common answer was Disciplined." or null. */
export function sustainedSentence(facet: string, weeks: { position: Position }[][]): string | null {
  const s = sustained(weeks)
  return s ? `For the last ${s.weeks} weeks, your most common answer was ${w(facet, s.position)}.` : null
}
