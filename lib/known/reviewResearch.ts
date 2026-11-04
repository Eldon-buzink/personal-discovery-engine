/**
 * lib/known/reviewResearch.ts
 *
 * One research note per trait review, so a pattern comes with context: what
 * is known about it in general (owner feedback 2026-11-04: "proven research
 * facts that could help the user"). [LAB COPY]: every note is a draft for the
 * owner to check against its source before it ships (`verified: false`).
 *
 *  - Only well-known, peer-reviewed findings, said plainly and without
 *    overclaiming ("tend to", "is linked to"). Never about the person, never
 *    a diagnosis, never advice beyond what the study tested.
 *  - Picked by what the review found: the kind of days in the pattern and
 *    the trait's group; otherwise the general note on day-to-day variation.
 */

import { domainOf } from './traitOrder'
import type { Tag } from './findings'

export interface ResearchNote { id: string; text: string; source: string; verified: boolean }

export const RESEARCH: Record<string, ResearchNote> = {
  variation: {
    id: 'variation',
    text: 'Most people vary a lot from day to day. When researchers check in with people several times a day, how much one person varies over a week is about as large as the differences between people.',
    source: 'Fleeson, 2001, Journal of Personality and Social Psychology',
    verified: false,
  },
  'people-energy': {
    id: 'people-energy',
    text: 'People tend to feel more energetic and upbeat in the moments they act more outgoing, and this holds for quieter people too.',
    source: 'Fleeson, Malanos and Achille, 2002, Journal of Personality and Social Psychology',
    verified: false,
  },
  'rest-detach': {
    id: 'rest-detach',
    text: 'Switching off from work in your free time is linked to less exhaustion and a better mood. The link holds across many studies of working adults.',
    source: 'Sonnentag and Fritz, 2015, Journal of Organizational Behavior',
    verified: false,
  },
  memory: {
    id: 'memory',
    text: 'When people look back on an experience, they tend to remember its most intense moment and how it ended more than the rest of it.',
    source: 'Kahneman, Fredrickson, Schreiber and Redelmeier, 1993, Psychological Science',
    verified: false,
  },
  'if-then': {
    id: 'if-then',
    text: 'Plans in the form "If this happens, then I will do that" help people follow through. Across 94 studies they made a clear difference.',
    source: 'Gollwitzer and Sheeran, 2006, Advances in Experimental Social Psychology',
    verified: false,
  },
}

/** The note for a review: from the pattern's days and the trait's group, else day-to-day variation. */
export function researchFor(facet: string, tag: Tag | 'others' | null): ResearchNote {
  const domain = domainOf(facet)
  if ((tag === 'people' || tag === 'alone') && domain === 'Extraversion') return RESEARCH['people-energy']
  if ((tag === 'rest' || tag === 'work') && domain === 'Neuroticism') return RESEARCH['rest-detach']
  return RESEARCH.variation
}
