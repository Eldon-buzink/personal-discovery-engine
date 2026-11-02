/**
 * lib/known/findings.ts
 *
 * Finding detection for the reviews (NEXT_PUBLIC_REVIEW_FINDINGS): for one
 * trait in one window, do the answers on days with a context tag differ from
 * the answers on other days (tag vs rest), or from days with another tag
 * (tag vs tag)? Generic across all 30 Ring 1 traits. Pure functions.
 *
 * A finding only ever describes counts in two groups of the person's own
 * days. It never claims a cause, a prediction, that one answer is better,
 * a comparison with other people, or anything about what notes say.
 *
 *  - "other" (Something else) never produces a finding; it only filters.
 *  - Days carrying both tags are left out of a tag-vs-tag comparison.
 *  - Strength of evidence: a one-sided Fisher exact test on "answer X or not"
 *    between the two groups (the exact permutation check for a yes/no
 *    outcome). Computed internally to rank and gate; never shown.
 *
 * The thresholds live in FINDING_RULE and are tuned by the seeded simulation
 * in findings.sim.test.ts (false findings on shuffled data under 5% per
 * review, for a week, a month and a quarter).
 */

import type { Position } from './reviewRules'

export type Tag = 'work' | 'people' | 'alone' | 'rest' | 'other'
/** Tags that can produce a finding ("other" never does). */
export const FINDING_TAGS: Tag[] = ['work', 'people', 'alone', 'rest']
export const ANSWERS: Position[] = ['low', 'mid', 'high']

export interface CheckDay { date: string; position: Position; tags: Tag[]; note?: string | null }

export interface FindingRule {
  /** Each group needs at least this many check-in days. */
  minDays: number
  /** The answer's share differs by at least this much between the groups (0.5 = 50 points). */
  minGap: number
  /** The answer is more than half of its own group. */
  majority: boolean
  /** One-sided Fisher exact p at most this (strength of evidence). */
  maxP: number
  /** Each group's days span at least this many different weeks (1 = no persistence requirement). */
  minWeeks: number
  /** Tag-vs-tag pairs to compare (all pairs when omitted). */
  pairs?: [Tag, Tag][]
  /** The difference must point the same way in the first and the second half of the window. */
  halves?: boolean
}

/** The natural contrasts: people with time alone, work with rest. */
export const NATURAL_PAIRS: [Tag, Tag][] = [['people', 'alone'], ['work', 'rest']]

/** The rule as first proposed (Phase 1), kept for comparison in the simulation. */
export const PROPOSED_RULE: FindingRule = { minDays: 3, minGap: 0.5, majority: true, maxP: 1, minWeeks: 1 }

/**
 * The tuned rule. Seeded simulation (scripts/lab-finding-sim.ts, 1,500
 * people per window, 2 to 4 traits each, shuffled answers): false findings
 * per review 0% (week), 4.3% (month), 3.8% (quarter). The proposed rule gives
 * 31%, 83% and 29%. What decided it: the strength-of-evidence gate (p) and
 * comparing tags against each other only for the natural pairs; more minimum
 * days, a wider gap and persistence across weeks or halves barely changed
 * the false rate once p was in place.
 */
export const FINDING_RULE: FindingRule = { minDays: 3, minGap: 0.5, majority: true, maxP: 0.005, minWeeks: 1, pairs: [['people', 'alone'], ['work', 'rest']] }

/** At most this many extra findings behind "More". */
export const MORE_CAP = 2

export interface Finding {
  kind: 'tag-vs-rest' | 'tag-vs-tag'
  /** The group where the answer is the majority; 'others' means every day without the tag. */
  a: Tag | 'others'
  b: Tag | 'others'
  answer: Position
  aCount: number
  aTotal: number
  bCount: number
  bTotal: number
  gap: number
  /** Internal strength of evidence; never shown. */
  p: number
  /** Stable id: answer|a|b (the window and trait are added by the caller). */
  key: string
  /** The dates in each group, joined; two findings with the same two groups are one contrast. */
  groups: string
}

// ── Fisher exact (one-sided, upper tail for group A) ─────────────────────────

const LOG_FACT: number[] = [0]
function logFact(n: number): number {
  for (let i = LOG_FACT.length; i <= n; i++) LOG_FACT[i] = LOG_FACT[i - 1] + Math.log(i)
  return LOG_FACT[n]
}
const logChoose = (n: number, k: number) => logFact(n) - logFact(k) - logFact(n - k)

/**
 * P(group A has at least `a` "yes" days | the totals), for A of size nA and B
 * of size nB with `a + b` yes days overall: the hypergeometric upper tail.
 */
export function fisherUpper(a: number, nA: number, b: number, nB: number): number {
  const yes = a + b, n = nA + nB
  const denom = logChoose(n, yes)
  let p = 0
  for (let k = a; k <= Math.min(nA, yes); k++) {
    if (yes - k > nB) continue
    p += Math.exp(logChoose(nA, k) + logChoose(nB, yes - k) - denom)
  }
  return Math.min(1, p)
}

// ── Detection ────────────────────────────────────────────────────────────────

/** ISO week id of a yyyy-MM-dd date (Monday start), for the persistence check. */
function weekId(date: string): number {
  const d = new Date(`${date}T12:00:00Z`)
  const day = (d.getUTCDay() + 6) % 7
  return Math.floor((d.getTime() / 86_400_000 - day + 3) / 7)
}

/** In each half of the window (by date), the answer is more common in `hi` than in `lo`. */
function sameWayInBothHalves(hi: CheckDay[], lo: CheckDay[], answer: Position): boolean {
  const dates = [...hi, ...lo].map((d) => d.date).sort()
  const mid = dates[Math.floor(dates.length / 2)]
  const share = (ds: CheckDay[]) => (ds.length ? ds.filter((d) => d.position === answer).length / ds.length : NaN)
  return [(d: CheckDay) => d.date < mid, (d: CheckDay) => d.date >= mid].every((inHalf) => {
    const h = hi.filter(inHalf), l = lo.filter(inHalf)
    return h.length > 0 && l.length > 0 && share(h) > share(l)
  })
}

function compare(kind: Finding['kind'], aTag: Tag | 'others', bTag: Tag | 'others', A: CheckDay[], B: CheckDay[], rule: FindingRule): Finding[] {
  if (A.length < rule.minDays || B.length < rule.minDays) return []
  if (new Set(A.map((d) => weekId(d.date))).size < rule.minWeeks || new Set(B.map((d) => weekId(d.date))).size < rule.minWeeks) return []
  const sig = (ds: CheckDay[]) => ds.map((d) => d.date).sort().join(',')
  const groups = [sig(A), sig(B)].sort().join('|')
  const out: Finding[] = []
  for (const answer of ANSWERS) {
    for (const [hi, lo, hiTag, loTag] of [[A, B, aTag, bTag], [B, A, bTag, aTag]] as const) {
      const hiCount = hi.filter((d) => d.position === answer).length
      const loCount = lo.filter((d) => d.position === answer).length
      const gap = hiCount / hi.length - loCount / lo.length
      if (gap < rule.minGap) continue
      if (rule.majority && !(hiCount > hi.length / 2)) continue
      const p = fisherUpper(hiCount, hi.length, loCount, lo.length)
      if (p > rule.maxP) continue
      if (rule.halves && !sameWayInBothHalves(hi, lo, answer)) continue
      out.push({ kind, a: hiTag, b: loTag, answer, aCount: hiCount, aTotal: hi.length, bCount: loCount, bTotal: lo.length, gap, p, key: `${answer}|${hiTag}|${loTag}`, groups })
    }
  }
  return out
}

/** Every finding for one trait's days in one window, strongest first. */
export function detectFindings(days: CheckDay[], rule: FindingRule = FINDING_RULE): Finding[] {
  const found: Finding[] = []
  for (const t of FINDING_TAGS) {
    found.push(...compare('tag-vs-rest', t, 'others', days.filter((d) => d.tags.includes(t)), days.filter((d) => !d.tags.includes(t)), rule))
  }
  const pairs = rule.pairs ?? FINDING_TAGS.flatMap((t1, i) => FINDING_TAGS.slice(i + 1).map((t2) => [t1, t2] as [Tag, Tag]))
  for (const [t1, t2] of pairs) {
    const A = days.filter((d) => d.tags.includes(t1) && !d.tags.includes(t2))
    const B = days.filter((d) => d.tags.includes(t2) && !d.tags.includes(t1))
    found.push(...compare('tag-vs-tag', t1, t2, A, B, rule))
  }
  return rankFindings(found)
}

/** Strongest evidence first (lowest p), then the larger gap, then more days, then two tags over one tag against every other day, then the one that names a tag first. */
export function rankFindings(fs: Finding[]): Finding[] {
  return [...fs].sort((x, y) => x.p - y.p || y.gap - x.gap || (y.aTotal + y.bTotal) - (x.aTotal + x.bTotal) || Number(x.kind === 'tag-vs-rest') - Number(y.kind === 'tag-vs-rest') || Number(x.a === 'others') - Number(y.a === 'others') || x.key.localeCompare(y.key))
}

/**
 * One headline, at most MORE_CAP more. One contrast (the same two groups) is
 * one finding, whichever answer showed it, so "More" never repeats the
 * headline from the other side. The same groups of days under other names
 * count as the same contrast too: when every day is tagged Work or Rest,
 * "Rest days" against "Work days" and against "other days" are one finding.
 */
export function headline(fs: Finding[]): { headline: Finding | null; more: Finding[] } {
  const ranked = rankFindings(fs)
  const seen = new Set<string>()
  const unique = ranked.filter((f) => { const k = [f.a, f.b].sort().join('|'); if (seen.has(k) || seen.has(f.groups)) return false; seen.add(k); seen.add(f.groups); return true })
  return { headline: unique[0] ?? null, more: unique.slice(1, 1 + MORE_CAP) }
}

/** What is still missing before a tag-vs-rest comparison can be made: days with and days without. */
export function collecting(days: CheckDay[], tag: Tag, rule: FindingRule = FINDING_RULE): { withTag: number; without: number; need: number } {
  return { withTag: days.filter((d) => d.tags.includes(tag)).length, without: days.filter((d) => !d.tags.includes(tag)).length, need: rule.minDays }
}
