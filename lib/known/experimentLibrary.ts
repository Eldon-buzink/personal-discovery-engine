/**
 * lib/known/experimentLibrary.ts
 *
 * The vetted library of small experiments ("If ___, then I will ___") offered
 * after a finding (NEXT_PUBLIC_REVIEW_FINDINGS). Written and approved by the
 * owner only; never generated per person. Generic across the Ring 1 traits.
 *
 *  - An option matches a trait, an answer position and a context tag;
 *    'any' matches everything. Lookup prefers the exact match, then falls
 *    back to the trait's 'any answer, any tag' options.
 *  - Only status 'approved' is offered. Every seed below is a draft.
 *  - id + version: an experiment stores both, so changing an option's
 *    wording (bump the version) never rewrites someone's past experiment.
 *  - EXPERIMENT_EXCLUDED_FACETS: no experiment offers at all (findings and
 *    the library link only). Starts with the Emotional range cluster;
 *    add any trait the owner marks later.
 */

import type { Position } from './reviewRules'
import type { Tag } from './findings'

export interface ExperimentOption {
  id: string
  version: number
  facet: string
  position: Position | 'any'
  tag: Tag | 'any'
  if: string
  then: string
  status: 'draft' | 'approved'
}

/** No experiment offers for these traits in this version. */
export const EXPERIMENT_EXCLUDED_FACETS: readonly string[] = [
  // Emotional range
  'Anxiety', 'Anger', 'Depression', 'Self-Consciousness', 'Immoderation', 'Vulnerability',
]

/** [LAB COPY] Drafts for the owner to review. First person; none approved yet. */
export const EXPERIMENT_LIBRARY: ExperimentOption[] = [
  { id: 'gregariousness-high-people-1', version: 1, facet: 'Gregariousness', position: 'high', tag: 'people', if: 'If I have a free evening this week,', then: 'then I will spend it with at least one person.', status: 'draft' },
  { id: 'gregariousness-any-alone-1', version: 1, facet: 'Gregariousness', position: 'any', tag: 'alone', if: "If I've been on my own most of the day,", then: 'then I will reach out to one person, even briefly.', status: 'draft' },
  { id: 'activity-high-people-1', version: 1, facet: 'Activity Level', position: 'high', tag: 'people', if: 'If I have a free hour on a work day,', then: 'then I will spend it with someone.', status: 'draft' },
  { id: 'activity-low-alone-1', version: 1, facet: 'Activity Level', position: 'low', tag: 'alone', if: 'If my afternoon is quiet and slow,', then: 'then I will take a short walk or call a friend.', status: 'draft' },
  { id: 'activity-any-any-1', version: 1, facet: 'Activity Level', position: 'any', tag: 'any', if: 'If I notice my pace in the afternoon,', then: 'then I will write down who I spent the morning with.', status: 'draft' },
  { id: 'assertiveness-mid-work-1', version: 1, facet: 'Assertiveness', position: 'mid', tag: 'work', if: 'If a meeting starts without a plan,', then: 'then I will suggest one first step.', status: 'draft' },
  { id: 'orderliness-any-work-1', version: 1, facet: 'Orderliness', position: 'any', tag: 'work', if: 'If I start my workday,', then: "then I will write down one thing I'd like to get done.", status: 'draft' },
  { id: 'self-discipline-mid-rest-1', version: 1, facet: 'Self-Discipline', position: 'mid', tag: 'rest', if: 'If I skip something I planned,', then: 'then I will pick a ten-minute version for the next morning.', status: 'draft' },
]

/**
 * The options to offer after a finding: up to `max`, approved only (pass
 * includeDrafts for the lab), exact trait/answer/tag first, then the trait's
 * any/any options. None for an excluded trait.
 */
export function optionsFor(facet: string, position: Position, tag: Tag, opts: { max?: number; includeDrafts?: boolean } = {}): ExperimentOption[] {
  if (EXPERIMENT_EXCLUDED_FACETS.includes(facet)) return []
  const pool = EXPERIMENT_LIBRARY.filter((o) => o.facet === facet && (opts.includeDrafts || o.status === 'approved'))
  const exact = pool.filter((o) => (o.position === position || o.position === 'any') && (o.tag === tag || o.tag === 'any') && !(o.position === 'any' && o.tag === 'any'))
  const fallback = pool.filter((o) => o.position === 'any' && o.tag === 'any')
  return [...exact, ...fallback].slice(0, opts.max ?? 3)
}

export function experimentsAllowed(facet: string): boolean {
  return !EXPERIMENT_EXCLUDED_FACETS.includes(facet)
}
