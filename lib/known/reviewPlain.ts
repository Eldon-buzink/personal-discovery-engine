/**
 * lib/known/reviewPlain.ts
 *
 * The plain-words review (owner feedback 2026-11-03): the review talks about
 * the trait the person knows (their report word) and says what the period
 * means in everyday words, instead of reflecting the answers back. Answer
 * words never lead; they sit behind "What is this based on".
 *
 *  - Level: low 0, mid 1, high 2. A period's level is its average.
 *  - The headline compares the period with the report: "This week was
 *    slower than your report suggests." A difference under LEVEL_GAP reads
 *    as "much like your report".
 *  - The tag line compares two groups of days inside the period when each
 *    has at least TAG_MIN_DAYS days and their levels differ by TAG_GAP or
 *    more: "Days with people were busier than days alone." A week is a small
 *    sample; this line is an interpretation and can be wrong (owner's call).
 *  - The month line says the same about a finding that passed the finding
 *    engine (lib/known/findings.ts), so it holds up: "tend to be".
 *  - No causes, advice, praise or predictions. No dashes.
 */

import type { CheckDay, Finding, Tag } from './findings'
import type { Position } from './reviewRules'

/** [LAB COPY] Each trait's two directions, as comparatives: lower end, higher end. */
export const TRAIT_PLAIN: Record<string, { lower: string; higher: string }> = {
  Anxiety: { lower: 'calmer', higher: 'more on edge' },
  Anger: { lower: 'calmer', higher: 'more easily stirred' },
  Depression: { lower: 'lighter', higher: 'heavier' },
  'Self-Consciousness': { lower: 'more at ease', higher: 'more self-conscious' },
  Immoderation: { lower: 'more restrained', higher: 'more indulgent' },
  Vulnerability: { lower: 'steadier under pressure', higher: 'more stretched' },
  Friendliness: { lower: 'more reserved', higher: 'warmer' },
  Gregariousness: { lower: 'quieter', higher: 'more social' },
  Assertiveness: { lower: 'more in the background', higher: 'more take-charge' },
  'Activity Level': { lower: 'slower', higher: 'busier' },
  'Excitement-Seeking': { lower: 'more low-key', higher: 'more daring' },
  Cheerfulness: { lower: 'more serious', higher: 'more upbeat' },
  Imagination: { lower: 'more down to earth', higher: 'more imaginative' },
  'Artistic Interests': { lower: 'more practical', higher: 'more taken with beauty' },
  Emotionality: { lower: 'more even', higher: 'more in touch with feelings' },
  Adventurousness: { lower: 'more set in routine', higher: 'more open to new things' },
  Intellect: { lower: 'more hands-on', higher: 'more thoughtful' },
  Liberalism: { lower: 'more traditional', higher: 'more questioning' },
  Trust: { lower: 'more guarded', higher: 'more trusting' },
  Morality: { lower: 'more flexible', higher: 'more principled' },
  Altruism: { lower: 'more self-focused', higher: 'more giving' },
  Cooperation: { lower: 'more direct', higher: 'more accommodating' },
  Modesty: { lower: 'more confident', higher: 'more modest' },
  Sympathy: { lower: 'more objective', higher: 'more caring' },
  'Self-Efficacy': { lower: 'more unsure', higher: 'more self-assured' },
  Orderliness: { lower: 'looser', higher: 'more organized' },
  Dutifulness: { lower: 'more relaxed about commitments', higher: 'more dutiful' },
  'Achievement-Striving': { lower: 'more laid-back', higher: 'more driven' },
  'Self-Discipline': { lower: 'looser', higher: 'more disciplined' },
  Cautiousness: { lower: 'quicker to act', higher: 'more careful' },
}

export const LEVEL_GAP = 0.5
export const TAG_MIN_DAYS = 2
export const TAG_GAP = 0.75

const LEVEL: Record<Position, number> = { low: 0, mid: 1, high: 2 }
export const levelOf = (ds: { position: Position }[]) => (ds.length ? ds.reduce((s, d) => s + LEVEL[d.position], 0) / ds.length : NaN)

/** Days in a group, as a phrase that can start a sentence. */
export const GROUP_PHRASE: Record<Tag | 'others', string> = { people: 'Days with people', alone: 'Days alone', work: 'Work days', rest: 'Rest days', other: 'Other days', others: 'Other days' }
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

export type Period = 'week' | 'month' | 'quarter'

/** How the period sat next to the report: -1 lower, 0 much the same, 1 higher. Null without a report or days. */
export function shiftFromReport(ds: { position: Position }[], report: Position | null): -1 | 0 | 1 | null {
  if (!report || !ds.length) return null
  const d = levelOf(ds) - LEVEL[report]
  return Math.abs(d) < LEVEL_GAP ? 0 : d < 0 ? -1 : 1
}

/** "This week was slower than your report suggests." / "This week was much like your report." */
export function plainHeadline(facet: string, ds: { position: Position }[], report: Position | null, period: Period = 'week'): string | null {
  const s = shiftFromReport(ds, report)
  const plain = TRAIT_PLAIN[facet]
  if (s === null || !plain) return null
  if (s === 0) return `This ${period} was much like your report.`
  return `This ${period} was ${s < 0 ? plain.lower : plain.higher} than your report suggests.`
}

/** Two groups of days inside the period, as compared by plainTagLine. */
function groups(ds: CheckDay[]): { a: Tag | 'others'; b: Tag | 'others'; A: CheckDay[]; B: CheckDay[] }[] {
  const has = (t: Tag) => (d: CheckDay) => d.tags.includes(t)
  const pairs: [Tag, Tag][] = [['people', 'alone'], ['work', 'rest']]
  const out: { a: Tag | 'others'; b: Tag | 'others'; A: CheckDay[]; B: CheckDay[] }[] = pairs.map(([a, b]) => ({ a, b, A: ds.filter((d) => has(a)(d) && !has(b)(d)), B: ds.filter((d) => has(b)(d) && !has(a)(d)) }))
  for (const t of ['people', 'alone', 'work', 'rest'] as Tag[]) out.push({ a: t, b: 'others', A: ds.filter(has(t)), B: ds.filter((d) => !has(t)(d)) })
  return out
}

/**
 * The biggest difference between two groups of days in the period, in plain
 * words, or null. Pairs (people and alone, work and rest) come before a tag
 * against every other day when the difference is the same.
 * "Days with people were busier than days alone."
 */
export function plainTagLine(facet: string, ds: CheckDay[], tense: 'were' | 'tend to be' = 'were'): string | null {
  const plain = TRAIT_PLAIN[facet]
  if (!plain) return null
  const best = groups(ds)
    .filter((g) => g.A.length >= TAG_MIN_DAYS && g.B.length >= TAG_MIN_DAYS)
    .map((g) => ({ ...g, d: levelOf(g.A) - levelOf(g.B) }))
    .filter((g) => Math.abs(g.d) >= TAG_GAP)
    .sort((x, y) => Math.abs(y.d) - Math.abs(x.d))[0]
  if (!best) return null
  return `${GROUP_PHRASE[best.a]} ${tense} ${best.d > 0 ? plain.higher : plain.lower} than ${lowerFirst(GROUP_PHRASE[best.b])}.`
}

/** A finding that passed the engine, in plain words. "Days with people tend to be busier than other days." */
export function plainFinding(facet: string, f: Finding, ds: CheckDay[]): string | null {
  const plain = TRAIT_PLAIN[facet]
  if (!plain) return null
  const inGroup = (d: CheckDay, g: Tag | 'others', other: Tag | 'others') => (g === 'others' ? !d.tags.includes(other as Tag) : d.tags.includes(g) && (other === 'others' || !d.tags.includes(other)))
  const A = ds.filter((d) => inGroup(d, f.a, f.b)), B = ds.filter((d) => inGroup(d, f.b, f.a))
  const d = levelOf(A) - levelOf(B)
  if (!Number.isFinite(d) || d === 0) return null
  return `${GROUP_PHRASE[f.a]} tend to be ${d > 0 ? plain.higher : plain.lower} than ${lowerFirst(GROUP_PHRASE[f.b])}.`
}

/** "It has been that way every week this month." Only when every full week shifted the same way as the month. */
export function plainSustained(weeks: { position: Position }[][], report: Position | null): string | null {
  const shifts = weeks.filter((w) => w.length >= 3).map((w) => shiftFromReport(w, report))
  if (shifts.length < 3 || shifts[0] === 0 || shifts[0] === null || !shifts.every((s) => s === shifts[0])) return null
  return shifts.length === weeks.length ? 'It has been that way every week this month.' : `It has been that way in ${shifts.length} of the ${weeks.length} weeks.`
}
