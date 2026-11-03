// Report lab: "Track something else" for the demo person. Every suggestion is
// one of the report's own traits, with the person's report word and its
// cluster colour. The real suggestions come from the model
// (app/actions/suggestTraits.ts); the lab has no signed-in person and no AI
// key, so it uses a keyword match that stands in for it. Lab only.

import { TRAIT_WORDS } from '@/lib/known/scoring'
import { hashSeed } from '@/lib/blobs'
import { suggestCandidates, SUGGEST_MAX, type TraitSuggestion } from '@/lib/known/traitSuggest'
import type { Position } from '@/lib/known/reviewRules'

export const TRACK_VIEWS = ['manage', 'manage-suggested', 'manage-full', 'manage-nomatch', 'manage-more'] as const
export type TrackViewId = (typeof TRACK_VIEWS)[number]

/** The demo person's practice (the same three as the review loop board). */
export const ACTIVE = ['Activity Level', 'Self-Discipline', 'Orderliness']
export const ACTIVE_FULL = [...ACTIVE, 'Assertiveness']

const POS: Position[] = ['low', 'mid', 'high']
const DEMO_BAND: Record<string, Position> = { 'Activity Level': 'high', 'Self-Discipline': 'mid', Orderliness: 'mid', Gregariousness: 'high', Friendliness: 'high', Cheerfulness: 'mid', Anxiety: 'mid' }
/** The demo person's report word for a trait (fixed ones above, the rest seeded). */
export const reportWord = (facet: string) => TRAIT_WORDS[facet][DEMO_BAND[facet] ?? POS[hashSeed(facet) % 3]]

// [LAB COPY] Stand-in reasons; the model writes its own.
const MATCHES: { words: RegExp; facets: [string, string][] }[] = [
  { words: /social|people|friend|others|lonely|alone|party|company|connect/i, facets: [['Gregariousness', 'You asked about time with other people.'], ['Friendliness', 'How you warm up to people you meet.'], ['Cheerfulness', 'Your mood around others.']] },
  { words: /work|focus|procrastinat|discipline|habit|stick/i, facets: [['Self-Discipline', 'Keeping going when it gets hard.'], ['Achievement-Striving', 'How hard you push toward goals.'], ['Dutifulness', 'How you keep your commitments.']] },
  { words: /worr|anxi|stress|nervous|pressure/i, facets: [['Anxiety', 'How uncertainty sits with you.'], ['Vulnerability', 'How you hold up under pressure.']] },
  { words: /mood|sad|down|happy|cheer/i, facets: [['Depression', 'How your mood moves through the day.'], ['Cheerfulness', 'Your everyday emotional tone.']] },
  { words: /angry|anger|temper|irritat|annoy/i, facets: [['Anger', 'How you respond when something gets to you.'], ['Cooperation', 'How you handle disagreement.']] },
  { words: /energy|tired|pace|busy|rest/i, facets: [['Activity Level', 'Your pace through the day.'], ['Excitement-Seeking', 'Whether you go for new and lively things.']] },
  { words: /creativ|art|music|beauty|design/i, facets: [['Artistic Interests', 'Noticing beauty and design.'], ['Imagination', 'How much your mind wanders and plays.']] },
  { words: /confiden|speak up|lead|assert/i, facets: [['Assertiveness', 'Speaking up when it matters.'], ['Self-Efficacy', 'Feeling able to handle things.']] },
  { words: /spend|eat|snack|impuls|scroll|phone/i, facets: [['Immoderation', 'How you handle wanting something.'], ['Cautiousness', 'How you decide in the moment.']] },
  { words: /kind|help|care|give/i, facets: [['Altruism', "How you respond to someone else's need."], ['Sympathy', "How others' struggles land with you."]] },
]

/** The lab's stand-in for the model: same output shape, same rules (listed traits only, active ones left out, at most 3). */
export function labSuggest(text: string, active: readonly string[]): TraitSuggestion[] {
  const ids = new Set(suggestCandidates().map((c) => c.facetId))
  const out: TraitSuggestion[] = []
  for (const m of MATCHES) {
    if (!m.words.test(text)) continue
    for (const [facetId, reason] of m.facets) {
      if (ids.has(facetId) && !active.includes(facetId) && !out.some((o) => o.facetId === facetId)) out.push({ facetId, reason })
    }
  }
  return out.slice(0, SUGGEST_MAX)
}
