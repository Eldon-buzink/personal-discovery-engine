// Plain names for traits on the practice pages, instead of the science names
// (Anxiety, Self-Discipline). The person's own trait word from their report
// when this browser has it ("Watchful"); otherwise the two ends of the trait
// ("Untroubled or watchful"). The small line names the two ends.
//
// The practice tables only store facet ids, so the words come from the report
// saved in this browser (known_session). On another device they are missing
// and every trait falls back to its two ends.

import { computeFacetScore, facetTraitWords } from './scoring'
import { traitStrength } from './traitOrder'
import { facetDisplayLabel } from './miniAssessmentScoring'

export interface ReportTraits {
  words: Map<string, string>
  strength: Map<string, number>
  /** Which end the report found: low, mid or high. */
  directions: Map<string, 'low' | 'mid' | 'high'>
  /** The report's one-line quote for the trait ("You push yourself toward …"). */
  quotes: Map<string, string>
}

/** The person's trait words, directions, quotes and how clear-cut each is, from the saved report. */
export function readReportTraits(): ReportTraits {
  const words = new Map<string, string>()
  const strength = new Map<string, number>()
  const directions = new Map<string, 'low' | 'mid' | 'high'>()
  const quotes = new Map<string, string>()
  try {
    const s = JSON.parse(localStorage.getItem('known_session') ?? '{}')
    const answers = new Map<number, number>(
      (Array.isArray(s.responses) ? s.responses : []).map((r: { questionId: number; value: number }) => [r.questionId, r.value]),
    )
    for (const e of Array.isArray(s.patternContents) ? s.patternContents : []) {
      if (e.branch || !e.facet || !e.traitWord) continue
      words.set(e.facet, e.traitWord)
      strength.set(e.facet, traitStrength(computeFacetScore(e.facet, answers)))
      if (e.scoreDirection === 'low' || e.scoreDirection === 'mid' || e.scoreDirection === 'high') directions.set(e.facet, e.scoreDirection)
      if (typeof e.content?.trait_quote === 'string' && e.content.trait_quote.trim()) quotes.set(e.facet, e.content.trait_quote.trim())
    }
  } catch {}
  return { words, strength, directions, quotes }
}

const lower = (w: string) => w.charAt(0).toLowerCase() + w.slice(1)
const upper = (w: string) => w.charAt(0).toUpperCase() + w.slice(1)

/** "Untroubled or watchful", or the old label for a trait with no words. */
export function traitEndsName(facet: string): string {
  const w = facetTraitWords(facet)
  return w ? `${upper(w.low)} or ${lower(w.high)}` : facetDisplayLabel(facet)
}

/** "Between untroubled and watchful", or '' for a trait with no words. */
export function traitEndsLine(facet: string): string {
  const w = facetTraitWords(facet)
  return w ? `Between ${lower(w.low)} and ${lower(w.high)}` : ''
}

/** The name to show for a trait on the practice pages. */
export function practiceName(facet: string, words: Map<string, string>): string {
  return words.get(facet) ?? traitEndsName(facet)
}

/** "A", "A and B", "A, B and C". */
export function listWords(words: string[]): string {
  if (words.length <= 1) return words[0] ?? ''
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`
}
