/**
 * lib/known/reviewCopy.ts
 *
 * The line for each trait in a finished weekly review
 * (NEXT_PUBLIC_PRACTICE_DAILY): how the days leaned, set against what the
 * report found and against the week before. Plain words, no score.
 */

import { checkInOptionWord } from './checkInOptions'
import { computeDistribution, computeLean } from './weekSummary'

export type Direction = 'low' | 'mid' | 'high'
const ORDER: Direction[] = ['low', 'mid', 'high']

/** The answers given most often (more than one when tied), in low-mid-high order. */
function topOptions(options: string[]): string[] {
  const dist = computeDistribution(options.map((o) => ({ check_in_date: '', response_option: o })))
  const max = Math.max(0, ...Array.from(dist.values()))
  return ORDER.filter((o) => (dist.get(o) ?? 0) === max && max > 0)
}

/**
 * `options`: that week's answers for the trait. `previous`: the week before's
 * (empty when there were none).
 */
export function weekProgressLine(facetId: string, options: string[], reportDirection: Direction | null, previous: string[]): string {
  const w = (d: string) => checkInOptionWord(facetId, d)
  if (options.length === 0) return 'No check-ins for this trait that week.'
  const report = reportDirection ? ` Your report found ${w(reportDirection)}.` : ''

  const lean = computeLean(options).lean
  if (lean.type !== 'option') {
    const tied = topOptions(options)
    return tied.length === 2 ? `Your days were split between ${w(tied[0])} and ${w(tied[1])}.${report}` : `Your days were spread across all three answers.${report}`
  }

  const now = lean.value as Direction
  let line = `Most days you were ${w(now)}.`
  if (reportDirection) {
    const gap = Math.abs(ORDER.indexOf(now) - ORDER.indexOf(reportDirection))
    line += gap === 0
      ? ' That matches what your report found.'
      : gap === 1
        ? ` Your report found ${w(reportDirection)}, so this week leaned a little more ${w(now)}.`
        : ` Your report found ${w(reportDirection)}. This week leaned the other way.`
  }
  const before = previous.length ? computeLean(previous).lean : null
  if (before?.type === 'option') line += before.value === now ? ' Same as the week before.' : ` The week before: ${w(before.value)}.`
  return line
}
