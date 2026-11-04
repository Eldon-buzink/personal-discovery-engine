/**
 * lib/known/reviewFacts.ts
 *
 * The facts behind a review's insight (owner feedback 2026-11-04, round 4:
 * "I don't just want reflect, I want to provide insights"). A fact is a
 * connection the person can't see from one check-in:
 *
 *  - between: two traits moving together on the same days.
 *  - weekday: one weekday that keeps going its own way (3 of the last 4).
 *  - trend: a trait's weekly level moving one way three weeks running.
 *  - report-gap: every recent week away from the report, the same way.
 *
 * (Context patterns by tag come from findings.ts and reviewInsight.ts.)
 * Code finds and ranks the facts; the model only words them
 * (lib/known/reviewWriter.ts), so nothing it writes goes beyond what is here.
 * factLine gives each fact a plain sentence for the "Also" list and as the
 * fallback when no model is available. No dashes.
 */

import { answerLine } from './reviewInsight'
import { mostCommon, type Position } from './reviewRules'
import type { CheckDay, Tag } from './findings'

const ORDER: Position[] = ['low', 'mid', 'high']
const LEVEL: Record<Position, number> = { low: 0, mid: 1, high: 2 }
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const dayIndex = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay()
const q = (s: string) => `“${s}”`

export interface TraitDays { facet: string; name: string; report: Position | null; days: CheckDay[] }

export type Fact =
  | { kind: 'between'; facet: string; other: string; p: Position; otherP: Position; k: number; n: number; restK: number; restN: number; strength: number }
  | { kind: 'weekday'; facet: string; weekday: number; p: Position; k: number; n: number; strength: number }
  | { kind: 'trend'; facet: string; dir: 'up' | 'down'; weeks: number; strength: number }
  | { kind: 'report-gap'; facet: string; report: Position; top: Position; weeks: number; strength: number }

export const BETWEEN_MIN = 2
export const BETWEEN_GAP = 0.5

/**
 * Two traits on the same days: on the days trait A was at an answer (2 days
 * or more), trait B was at one answer far more often than on A's other days.
 */
export function betweenFacts(traits: TraitDays[]): Fact[] {
  const out: Fact[] = []
  for (const A of traits) for (const B of traits) {
    if (A.facet === B.facet) continue
    const bOn = new Map(B.days.map((d) => [d.date, d.position]))
    for (const p of ORDER) {
      const on = A.days.filter((d) => d.position === p && bOn.has(d.date))
      const off = A.days.filter((d) => d.position !== p && bOn.has(d.date))
      if (on.length < BETWEEN_MIN || off.length < BETWEEN_MIN) continue
      for (const otherP of ORDER) {
        const k = on.filter((d) => bOn.get(d.date) === otherP).length
        const restK = off.filter((d) => bOn.get(d.date) === otherP).length
        const gap = k / on.length - restK / off.length
        if (k >= BETWEEN_MIN && gap >= BETWEEN_GAP) out.push({ kind: 'between', facet: A.facet, other: B.facet, p, otherP, k, n: on.length, restK, restN: off.length, strength: gap + on.length / 20 })
      }
    }
  }
  // One fact per pair of traits: the strongest, whichever side it is told from.
  const best = new Map<string, Fact>()
  for (const f of out) { const key = [f.facet, (f as { other: string }).other].sort().join('|'); if (!best.has(key) || best.get(key)!.strength < f.strength) best.set(key, f) }
  return Array.from(best.values())
}

/**
 * One weekday that went its own way in at least 3 of its last 4 times, at an
 * answer that isn't the trait's most common. Left out when every one of those
 * days carries the tag that already explains the trait's pattern (Tuesdays
 * that are all People days say nothing new).
 */
export function weekdayFacts(facet: string, days: CheckDay[], explainedBy: Tag | 'others' | null = null): Fact[] {
  const top = mostCommon(days)
  const out: Fact[] = []
  for (let wd = 0; wd < 7; wd++) {
    const last = days.filter((d) => dayIndex(d.date) === wd).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4)
    if (last.length < 3) continue
    for (const p of ORDER) {
      if (p === top) continue
      const k = last.filter((d) => d.position === p).length
      if (k >= 3 && !(explainedBy && explainedBy !== 'others' && last.every((d) => d.tags.includes(explainedBy)))) out.push({ kind: 'weekday', facet, weekday: wd, p, k, n: last.length, strength: k / last.length })
    }
  }
  return out
}

/** The weekly level moving the same way for the last three weeks (each week 3 check-ins or more), by half a step or more in all. */
export function trendFact(facet: string, weeks: CheckDay[][]): Fact | null {
  const levels = weeks.filter((w) => w.length >= 3).map((w) => w.reduce((s, d) => s + LEVEL[d.position], 0) / w.length)
  if (levels.length < 3) return null
  const [a, b, c] = levels.slice(-3)
  if (b > a && c > b && c - a >= 0.5) return { kind: 'trend', facet, dir: 'up', weeks: 3, strength: c - a }
  if (b < a && c < b && a - c >= 0.5) return { kind: 'trend', facet, dir: 'down', weeks: 3, strength: a - c }
  return null
}

/** Every one of the recent weeks (3 or more) had the same most common answer, and it isn't the report's. */
export function reportGapFact(facet: string, report: Position | null, weeks: CheckDay[][]): Fact | null {
  const full = weeks.filter((w) => w.length >= 3)
  const tops = full.map((w) => mostCommon(w))
  if (!report || full.length < 3 || !tops[0] || tops[0] === report || !tops.every((t) => t === tops[0])) return null
  return { kind: 'report-gap', facet, report, top: tops[0], weeks: full.length, strength: 0.6 + full.length / 10 }
}

/** Strongest first. */
export const rankFacts = (fs: Fact[]) => [...fs].sort((x, y) => y.strength - x.strength)

/** A plain sentence for a fact, told from the trait whose review it is in. */
export function factLine(f: Fact, names: Record<string, string>): string {
  switch (f.kind) {
    case 'between':
      return `On the ${f.n} days you were at ${q(answerLine(f.facet, f.p))}, ${names[f.other]} was at ${q(answerLine(f.other, f.otherP))} on ${f.k} of them. On your other days, ${f.restK} of ${f.restN}.`
    case 'weekday':
      return `${WEEKDAYS[f.weekday]}s stand out: ${q(answerLine(f.facet, f.p))} on ${f.k} of the last ${f.n}.`
    case 'trend':
      return `Week by week it has gone ${f.dir === 'up' ? 'up' : 'down'} for ${f.weeks} weeks running.`
    case 'report-gap':
      return `For ${f.weeks} weeks running you were most often at ${q(answerLine(f.facet, f.top))}, where your report says ${q(answerLine(f.facet, f.report))}.`
  }
}

/** Facts that belong in one trait's review (a between fact counts for both traits). */
export const factsFor = (facet: string, fs: Fact[]) => fs.filter((f) => f.facet === facet || (f.kind === 'between' && f.other === facet))
