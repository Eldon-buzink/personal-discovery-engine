/**
 * lib/known/reviewInsight.ts
 *
 * The review as insight (owner feedback 2026-11-03, second round): one trait
 * at a time, in the person's own answer lines (the sentence after the answer
 * word, "Go, go, go"), which they already know from their check-in. Four
 * things, in order:
 *
 *  1. Where you were next to your report (whereLine).
 *  2. The days at the ends of the period: their tags and the person's own
 *     notes (endDaysLine).
 *  3. What tends to bring an answer out (meaningLine). In a week this is a
 *     hedged interpretation from few days ("seemed to"); in a month it is
 *     said plainly, with the numbers, and only for a pattern that passed
 *     the finding engine (findings.ts).
 *  4. When the person's own noticed line says the same, say so (backedUpLine).
 *
 * Interpretation yes, advice no: suggestions only come through the
 * experiment card. No dashes.
 */

import { getCheckInPrompt } from './checkInOptions'
import { MOSTLY_MIN_RATIO, MOSTLY_MIN_SHARE, counts, mostCommon, type Position } from './reviewRules'
import type { CheckDay, Finding, Tag } from './findings'

const ORDER: Position[] = ['low', 'mid', 'high']
const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const weekdayOf = (date: string) => WEEKDAY[new Date(`${date}T12:00:00Z`).getUTCDay()]
const q = (s: string) => `“${s}”`
const unstop = (s: string) => s.trim().replace(/[.!]+$/, '')

/** The answer's own line, without its word: "Energized. Go, go, go." gives "Go, go, go". */
export function answerLine(facet: string, p: Position): string {
  const label = getCheckInPrompt(facet).options[ORDER.indexOf(p)].label
  const i = label.indexOf('. ')
  return unstop(i >= 0 ? label.slice(i + 2) : label)
}

/** "mostly" only by the rule (more than half, and at least twice the next answer); otherwise "most often". */
function mostlyWord(ds: { position: Position }[], top: Position): string {
  const c = counts(ds)
  const next = Math.max(...ORDER.filter((p) => p !== top).map((p) => c[p]))
  return c[top] / ds.length > MOSTLY_MIN_SHARE && c[top] >= MOSTLY_MIN_RATIO * next ? 'mostly' : 'most often'
}

export type InsightPeriod = 'week' | 'month'

/**
 * 1. "Your report puts you at “Go, go, go”. This week you were mostly at “Steadily on the move”: 4 of 7 days."
 *    "Right where your report puts you: “I kept a decent pace” on 5 of 7 days."
 */
export function whereLine(facet: string, ds: { position: Position }[], report: Position | null, period: InsightPeriod = 'week'): string | null {
  if (!ds.length) return null
  const lead = period === 'week' ? 'This week' : 'This month'
  const c = counts(ds)
  const top = mostCommon(ds)
  if (!top) {
    const used = [...ORDER].sort((a, b) => c[b] - c[a]).filter((p) => c[p] > 0)
    return `${lead} moved around: ${used.map((p, i) => `${q(answerLine(facet, p))} on ${c[p]}${i === 0 ? ' days' : ''}`).join(', ')}.`
  }
  const share = `${c[top]} of ${ds.length} days`
  if (report === top) return `Right where your report puts you: ${q(answerLine(facet, top))} on ${share}.`
  const where = `${lead} you were ${mostlyWord(ds, top)} at ${q(answerLine(facet, top))}: ${share}.`
  return report ? `Your report puts you at ${q(answerLine(facet, report))}. ${where}` : where
}

/** "It came up most in every week." Only when every full week had the same most common answer and it isn't the report's. */
export function everyWeekLine(weeks: { position: Position }[][], report: Position | null): string | null {
  const full = weeks.filter((w) => w.length >= 3)
  const tops = full.map((w) => mostCommon(w))
  if (full.length < 3 || !tops[0] || tops[0] === report || !tops.every((t) => t === tops[0])) return null
  return full.length === weeks.length ? 'It came up most in every week.' : `It came up most in ${full.length} of the ${weeks.length} weeks.`
}

const TAG_TELLS = 0.6
const WITH_ONE: Record<Tag, string> = { people: 'with people', alone: 'on your own', work: 'a work day', rest: 'a rest day', other: 'tagged something else' }
const WITH_MANY: Record<Tag, string> = { people: 'with people', alone: 'on your own', work: 'work days', rest: 'rest days', other: 'tagged something else' }

/**
 * 2. The days at one answer, with what they share and the person's notes.
 * "Both your days at “Go, go, go” were with people: Tuesday (“Lunch with the team got me going”) and Saturday (“Long walk with Sam in the afternoon”)."
 */
export function endDaysLine(facet: string, ds: CheckDay[], p: Position): string | null {
  const days = ds.filter((d) => d.position === p)
  if (!days.length) return null
  const n = days.length
  const lead = n === 1 ? `Your one day at ${q(answerLine(facet, p))}` : n === 2 ? `Both your days at ${q(answerLine(facet, p))}` : `All ${n} of your days at ${q(answerLine(facet, p))}`
  // A shared tag only says something when it isn't on most days anyway.
  const shared = (['people', 'alone', 'work', 'rest'] as Tag[]).find((t) => days.every((d) => d.tags.includes(t)) && ds.filter((d) => d.tags.includes(t)).length <= TAG_TELLS * ds.length)
  const list = days.map((d) => (d.note ? `${weekdayOf(d.date)} (${q(unstop(d.note))})` : weekdayOf(d.date)))
  const joined = list.length <= 2 ? list.join(' and ') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`
  if (shared) return `${lead} ${n === 1 ? 'was' : 'were'} ${n === 1 ? WITH_ONE[shared] : WITH_MANY[shared]}: ${joined}.`
  return n === 1 ? `${lead} was ${joined}.` : `Your days at ${q(answerLine(facet, p))}: ${joined}.`
}

/** The ends worth telling: the highest and lowest answers used that aren't the most common one. */
export function endsToTell(ds: CheckDay[]): Position[] {
  const top = mostCommon(ds)
  const used = ORDER.filter((p) => ds.some((d) => d.position === p))
  if (used.length < 2) return []
  return [used[used.length - 1], used[0]].filter((p) => p !== top)
}

const NOUN: Record<Tag | 'others', string> = { people: 'Time with people', alone: 'Time on your own', work: 'Work', rest: 'Rest', other: 'Something else', others: 'Your other days' }
const DAYS: Record<Tag | 'others', string> = { people: 'days with people', alone: 'days on your own', work: 'work days', rest: 'rest days', other: 'other days', others: 'other days' }

/**
 * 3, a week: the biggest difference in how often one answer came up between
 * two kinds of days (at least 2 days each, and half the days apart or more).
 */
export function weekMeaning(ds: CheckDay[]): { a: Tag; p: Position } | null {
  const has = (t: Tag) => (d: CheckDay) => d.tags.includes(t)
  let best: { a: Tag; p: Position; gap: number } | null = null
  for (const [a, b] of [['people', 'alone'], ['alone', 'people'], ['work', 'rest'], ['rest', 'work']] as [Tag, Tag][]) {
    const A = ds.filter((d) => has(a)(d) && !has(b)(d)), B = ds.filter((d) => has(b)(d) && !has(a)(d))
    if (A.length < 2 || B.length < 2) continue
    for (const p of ORDER) {
      const inA = A.filter((d) => d.position === p).length
      const gap = inA / A.length - B.filter((d) => d.position === p).length / B.length
      if (inA >= 2 && gap >= 0.5 && (!best || gap > best.gap)) best = { a, p, gap }
    }
  }
  return best && { a: best.a, p: best.p }
}

/** "This week, time with people seemed to bring out “Go, go, go”." */
export function weekMeaningLine(facet: string, ds: CheckDay[]): string | null {
  const m = weekMeaning(ds)
  return m ? `This week, ${NOUN[m.a].toLowerCase()} seemed to bring out ${q(answerLine(facet, m.p))}.` : null
}

/**
 * 3, a month: a finding that passed the engine, said plainly with its numbers.
 * "Time with people brings out “Go, go, go” in you: 7 of your 8 days with people, against 1 of your 20 other days."
 */
export function monthMeaningLine(facet: string, f: Finding): string {
  const verb = f.a === 'others' ? 'bring' : 'brings'
  return `${NOUN[f.a]} ${verb} out ${q(answerLine(facet, f.answer))} in you: ${f.aCount} of your ${f.aTotal} ${DAYS[f.a]}, against ${f.bCount} of your ${f.bTotal} ${DAYS[f.b]}.`
}

const SAYS: Record<Tag, RegExp> = {
  people: /\b(people|someone|friends?|team|together|social|see(ing)? \w+)\b/i,
  alone: /\b(alone|on my own|by myself|home)\b/i,
  work: /\b(work|office|job|meetings?)\b/i,
  rest: /\b(rest|weekend|day off|relax)\b/i,
  other: /$^/,
}

/** 4. "In the week of Oct 19 you wrote “I have more energy on days I see people”. Your check-ins back that up." */
export function backedUpLine(f: Finding, noticed: { week: string; text: string }[]): string | null {
  const tag = f.a
  if (tag === 'others') return null
  const hit = noticed.find((n) => n.text !== 'Nothing new' && SAYS[tag].test(n.text))
  if (!hit) return null
  return `In the week of ${hit.week.split(' – ')[0]} you wrote ${q(unstop(hit.text))}. Your check-ins back that up.`
}

// ── The summary across traits (the review's first view) ──────────────────────

export interface TraitPeriod { facet: string; name: string; report: Position | null; days: CheckDay[]; finding?: Finding | null }

const listWords = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
export const REVIEW_MIN_DAYS = 3

/**
 * The period across every trait: how many days had a check-in, which traits
 * moved away from the report and which stayed, the clearest thing that went
 * with each, and which traits don't have enough yet.
 */
export function summaryLines(ts: TraitPeriod[], period: InsightPeriod, daysInPeriod: number): { lead: string; lines: string[]; most: string | null } {
  const ready = ts.filter((t) => t.days.length >= REVIEW_MIN_DAYS)
  const shifted = ready.filter((t) => { const top = mostCommon(t.days); return top && t.report && top !== t.report })
  const same = ready.filter((t) => t.report && mostCommon(t.days) === t.report)
  const word = period === 'week' ? 'this week' : 'this month'
  const lead = !ready.length ? `Not enough check-ins yet ${word} for a review.`
    : !shifted.length && !same.length ? `No trait had one clear answer ${word}. Each one moved around.`
    : !shifted.length ? `A ${period} that fits your report: ${same.length === 1 ? `${same[0].name} sat` : 'every trait sat'} where your report puts you.`
      : shifted.length === ready.length ? `Every trait moved away from your report ${word}.`
        // Some traits had no single most common answer: say only what is true.
        : !same.length ? `${listWords(shifted.map((t) => t.name))} moved away from your report ${word}. ${ready.length - shifted.length === 1 ? 'The other trait' : 'The others'} moved around.`
        : `${listWords(shifted.map((t) => t.name))} moved away from your report ${word}. ${listWords(same.map((t) => t.name))} stayed where it puts you.`
  const lines: string[] = []
  const checked = new Set(ts.flatMap((t) => t.days.map((d) => d.date))).size
  lines.push(`You checked in on ${checked} of ${daysInPeriod} days.`)
  for (const t of shifted) {
    const top = mostCommon(t.days)!
    lines.push(`${t.name}: ${mostlyWord(t.days, top)} ${q(answerLine(t.facet, top))}, where your report says ${q(answerLine(t.facet, t.report!))}.`)
  }
  for (const t of ready) {
    if (period === 'week') {
      const m = weekMeaning(t.days)
      if (m) lines.push(`${t.name}: ${NOUN[m.a].toLowerCase()} seemed to bring out ${q(answerLine(t.facet, m.p))}.`)
    } else if (t.finding) {
      lines.push(`${t.name}: ${NOUN[t.finding.a].toLowerCase()} ${t.finding.a === 'others' ? 'bring' : 'brings'} out ${q(answerLine(t.facet, t.finding.answer))}.`)
    }
  }
  for (const t of ts.filter((x) => x.days.length < REVIEW_MIN_DAYS)) lines.push(`${t.name} has ${t.days.length} ${t.days.length === 1 ? 'check-in' : 'check-ins'} ${word}. A review needs ${REVIEW_MIN_DAYS}.`)
  // The trait to open first: one with a pattern, else the one that moved, else the first ready one.
  const most = (ready.find((t) => (period === 'week' ? weekMeaning(t.days) : t.finding)) ?? shifted[0] ?? ready[0])?.facet ?? null
  return { lead, lines, most }
}

// ── What to take from it (owner feedback 2026-11-04) ─────────────────────────

const WHEN: Record<Tag | 'others', string> = { people: "when you're with people", alone: "when you're on your own", work: 'on work days', rest: 'on rest days', other: 'on those days', others: 'on your other days' }
const WHEN_PAST: Record<Tag | 'others', string> = { people: 'when you were with people', alone: 'when you were on your own', work: 'on work days', rest: 'on rest days', other: 'on those days', others: 'on your other days' }
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1)

/**
 * The pattern tied back to the trait the person knows (their report word).
 * "When you're with people, you're the Energized your report describes. On your other days, you're more “Steadily on the move”."
 */
export function takeawayLine(facet: string, name: string, report: Position | null, a: Tag | 'others', b: Tag | 'others', p: Position, bTop: Position | null, period: InsightPeriod): string | null {
  if (!report) return null
  const when = period === 'week' ? WHEN_PAST : WHEN
  const lead = period === 'week' ? 'This week, ' : ''
  const be = period === 'week' ? 'were' : "'re"
  const you = (w: string) => (period === 'week' ? `you ${w}` : `you${w}`)
  const rest = bTop && bTop !== p ? ` ${cap(when[b])}, ${you(be)} more ${q(answerLine(facet, bTop))}.` : ''
  if (p === report) return `${cap(lead + when[a])}, ${you(be)} the ${name} your report describes.${rest}`
  return `${cap(lead + when[a])}, ${you(be)} more ${q(answerLine(facet, p))}, which isn't where your report puts you.${rest}`
}

/** The days in a group of a week's meaning or a month's finding, and the most common answer on the other side. */
export function otherSideTop(ds: CheckDay[], a: Tag | 'others', b: Tag | 'others'): Position | null {
  const B = b === 'others' ? ds.filter((d) => !(a !== 'others' && d.tags.includes(a))) : ds.filter((d) => d.tags.includes(b) && !(a !== 'others' && d.tags.includes(a)))
  return mostCommon(B)
}

/** The other side of a week's pair (people and alone, work and rest). */
export const PAIR_OF: Record<Tag, Tag | 'others'> = { people: 'alone', alone: 'people', work: 'rest', rest: 'work', other: 'others' }

// ── Reasons ──────────────────────────────────────────────────────────────────

/** "You added a reason on 3 of 16 check-ins. Reasons are what let your review say why." Only when fewer than half have one. */
export function reasonsLine(ds: CheckDay[]): string | null {
  if (!ds.length) return null
  const n = ds.filter((d) => d.note && d.note.trim()).length
  if (n >= ds.length / 2) return null
  return `You added a reason on ${n} of ${ds.length} check-ins. Reasons are what let your review say why.`
}

/** The end days without a note: the ones worth asking about. */
export function daysWithoutWhy(ds: CheckDay[]): CheckDay[] {
  return endsToTell(ds).flatMap((p) => ds.filter((d) => d.position === p && !(d.note && d.note.trim())))
}

/** "What made Wednesday “I pushed through without much wavering”?" */
export function whyPrompt(facet: string, d: CheckDay): string {
  return `What made ${weekdayOf(d.date)} ${q(answerLine(facet, d.position))}?`
}

// ── The summary, one card per trait ──────────────────────────────────────────

export interface TraitCard { facet: string; name: string; ready: boolean; text: string }

/** One or two sentences per trait for the summary. */
export function traitCards(ts: TraitPeriod[], period: InsightPeriod): TraitCard[] {
  const word = period === 'week' ? 'this week' : 'this month'
  return ts.map((t) => {
    if (t.days.length < REVIEW_MIN_DAYS) return { facet: t.facet, name: t.name, ready: false, text: `${t.days.length} ${t.days.length === 1 ? 'check-in' : 'check-ins'} ${word}. A review needs ${REVIEW_MIN_DAYS}.` }
    const top = mostCommon(t.days)
    const where = !top ? 'It moved around.' : top === t.report ? 'Right where your report puts you.' : `${cap(mostlyWord(t.days, top))} ${q(answerLine(t.facet, top))}, where your report says ${q(answerLine(t.facet, t.report!))}.`
    let more = ''
    if (period === 'week') {
      const m = weekMeaning(t.days)
      if (m) more = ` ${NOUN[m.a]} seemed to bring out ${q(answerLine(t.facet, m.p))}.`
    } else if (t.finding) {
      more = ` ${NOUN[t.finding.a]} ${t.finding.a === 'others' ? 'bring' : 'brings'} out ${q(answerLine(t.facet, t.finding.answer))}.`
    }
    return { facet: t.facet, name: t.name, ready: true, text: where + more }
  })
}
