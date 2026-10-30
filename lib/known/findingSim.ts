/**
 * lib/known/findingSim.ts
 *
 * A seeded simulation of the finding engine, used by findings.sim.test.ts and
 * scripts/lab-finding-sim.ts. Generates people with realistic check-in
 * habits (most days, not all), a personal answer mix per trait and random
 * tags, and measures how often a review would show a finding.
 *
 *  - Shuffled data: answers are independent of tags, so every finding is a
 *    false one. Rate = share of reviews with at least one finding across all
 *    of the person's traits.
 *  - Seeded effect: on People days a trait leans one way and on Time alone
 *    days the other (strength `effect`); rate = share of reviews where the
 *    headline is that effect.
 */

import { detectFindings, type CheckDay, type FindingRule, type Tag } from './findings'
import type { Position } from './reviewRules'

const ANSWERS: Position[] = ['low', 'mid', 'high']

/** Mulberry32, the same seeded generator lib/blobs.ts uses (copied to keep this file free of React). */
export function seededRandom(s0: number): () => number {
  let seed = s0
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const WINDOW_DAYS = { week: 7, month: 28, quarter: 91 } as const
export type Window = keyof typeof WINDOW_DAYS

// How often each tag is tapped on a check-in day (independent), and how often a day is checked in.
const TAG_RATE: Record<Tag, number> = { work: 0.5, people: 0.4, alone: 0.35, rest: 0.2, other: 0.1 }
const CHECK_IN_RATE = 0.75

function pickWeighted(r: () => number, w: number[]): number {
  const s = w.reduce((a, b) => a + b, 0)
  let x = r() * s
  for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return i }
  return w.length - 1
}

function dateAt(i: number): string {
  // Windows start on a Monday (2026-09-28) so week counts are exact.
  const d = new Date(Date.UTC(2026, 8, 28 + i))
  return d.toISOString().slice(0, 10)
}

/** One person's days for one trait: a personal answer mix, random tags, optionally a seeded effect. */
export function simulateTrait(r: () => number, windowDays: number, effect = 0): CheckDay[] {
  const mix = [0.2 + r(), 0.6 + r() * 1.4, 0.2 + r()] // usually more middle answers, like real check-ins
  const days: CheckDay[] = []
  for (let i = 0; i < windowDays; i++) {
    if (r() > CHECK_IN_RATE) continue
    const tags = (Object.keys(TAG_RATE) as Tag[]).filter((t) => r() < TAG_RATE[t])
    let position = ANSWERS[pickWeighted(r, mix)]
    if (effect > 0) {
      const people = tags.includes('people') && !tags.includes('alone')
      const alone = tags.includes('alone') && !tags.includes('people')
      if (people && r() < effect) position = 'high'
      else if (alone && r() < effect) position = 'low'
    }
    days.push({ date: dateAt(i), position, tags })
  }
  return days
}

/** Share of reviews (people × window) with at least one finding on shuffled data. */
export function falseFindingRate(rule: FindingRule, window: Window, people = 1500, seed = 20261030): number {
  const r = seededRandom(seed + WINDOW_DAYS[window])
  let withFinding = 0
  for (let u = 0; u < people; u++) {
    const traits = 2 + Math.floor(r() * 3) // 2 to 4 traits followed
    let any = false
    for (let t = 0; t < traits; t++) if (detectFindings(simulateTrait(r, WINDOW_DAYS[window]), rule).length) any = true
    if (any) withFinding++
  }
  return withFinding / people
}

/** Share of reviews where a seeded People-vs-Time-alone effect is the headline finding. */
export function detectionRate(rule: FindingRule, window: Window, effect: number, people = 800, seed = 7): number {
  const r = seededRandom(seed + WINDOW_DAYS[window] * 13)
  let hit = 0
  for (let u = 0; u < people; u++) {
    const f = detectFindings(simulateTrait(r, WINDOW_DAYS[window], effect), rule)[0]
    if (f && ((f.a === 'people' && f.answer === 'high') || (f.a === 'alone' && f.answer === 'low') || (f.b === 'people' && f.answer === 'low') || (f.b === 'alone' && f.answer === 'high'))) hit++
  }
  return hit / people
}
