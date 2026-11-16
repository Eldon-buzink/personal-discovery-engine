/**
 * lib/known/reviewInsightData.ts
 *
 * The real review as insight (NEXT_PUBLIC_PRACTICE_INSIGHT), from what is
 * already stored: check-ins only, no day tags and no weekly question yet
 * (owner, 2026-11-16). Turns stored check-ins into the shapes the review
 * helpers use (lib/known/reviewInsight.ts, reviewFacts.ts) and finds the
 * facts for each trait and for the whole period.
 *
 * Nothing here reads notes into a fact: the facts are counts and trait
 * words, and they are all the model gets (owner, 2026-11-16: no notes to
 * Claude).
 */

import { addDays, format } from 'date-fns'
import type { CheckDay } from './findings'
import type { Position } from './reviewRules'
import { betweenFacts, factLine, factsFor, rankFacts, reportGapFact, trendFact, weekdayFacts, type Fact } from './reviewFacts'
import { REVIEW_MIN_DAYS } from './reviewInsight'

export interface StoredCheckIn { facet_activation_id: string; check_in_date: string; response_option: string; note: string | null }

export interface InsightTrait {
  facet: string
  name: string
  report: Position | null
  /** Check-ins in the period under review. */
  days: CheckDay[]
  /** The 28 days ending with the period (for weekdays that keep standing out). */
  month: CheckDay[]
  /** The 4 weeks ending with the period, oldest first (for the gap with the report). */
  weeks4: CheckDay[][]
  /** The 13 weeks ending with the period, oldest first (for trends). */
  quarter: CheckDay[][]
}

const POSITIONS = new Set(['low', 'mid', 'high'])
const key = (d: Date) => format(d, 'yyyy-MM-dd')

export function toDays(rows: StoredCheckIn[]): CheckDay[] {
  return rows
    .filter((r) => POSITIONS.has(r.response_option) && r.check_in_date.length === 10)
    .map((r) => ({ date: r.check_in_date, position: r.response_option as Position, tags: [], note: r.note }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

/** Days from `from` up to and including `to` (yyyy-MM-dd). */
export const daysIn = (ds: CheckDay[], from: string, to: string) => ds.filter((d) => d.date >= from && d.date <= to)

/** `count` 7-day blocks ending on `end`, oldest first. */
export function weeksEnding(ds: CheckDay[], end: Date, count: number): CheckDay[][] {
  return Array.from({ length: count }, (_, i) => {
    const k = count - 1 - i
    const to = addDays(end, -7 * k)
    return daysIn(ds, key(addDays(to, -6)), key(to))
  })
}

export function buildInsightTraits(
  traits: { activationId: string; facetId: string }[],
  rows: StoredCheckIn[],
  nameOf: (facet: string) => string,
  reportOf: (facet: string) => Position | null,
  start: Date,
  end: Date,
): InsightTrait[] {
  return traits.map((t) => {
    const all = toDays(rows.filter((r) => r.facet_activation_id === t.activationId))
    return {
      facet: t.facetId,
      name: nameOf(t.facetId),
      report: reportOf(t.facetId),
      days: daysIn(all, key(start), key(end)),
      month: daysIn(all, key(addDays(end, -27)), key(end)),
      weeks4: weeksEnding(all, end, 4),
      quarter: weeksEnding(all, end, 13),
    }
  })
}

const ready = (t: InsightTrait) => t.days.length >= REVIEW_MIN_DAYS

/** Every fact the code finds across the traits under review, strongest first. */
export function allFacts(ts: InsightTrait[]): Fact[] {
  const peers = ts.filter(ready).map((t) => ({ facet: t.facet, name: t.name, report: t.report, days: t.days }))
  const found: Fact[] = [...betweenFacts(peers)]
  for (const t of ts.filter(ready)) {
    found.push(...weekdayFacts(t.facet, t.month, null))
    const trend = trendFact(t.facet, t.quarter); if (trend) found.push(trend)
    const gap = reportGapFact(t.facet, t.report, t.weeks4); if (gap) found.push(gap)
  }
  return rankFacts(found)
}

export const namesOf = (ts: InsightTrait[]): Record<string, string> => Object.fromEntries(ts.map((t) => [t.facet, t.name]))

/** One trait's facts as plain lines, strongest first. */
export function traitFactLines(t: InsightTrait, ts: InsightTrait[]): string[] {
  return factsFor(t.facet, allFacts(ts)).map((f) => factLine(f, namesOf(ts)))
}
