'use server'

// "Track something else": up to 3 of the report's traits that fit what the
// person wants to track (lib/known/traitSuggest.ts). Signed in only, rate
// limited. The text is sent once for the match and never stored or logged.
// Without a key (local development) it says so; the lab falls back to a
// keyword match of its own.

import Anthropic from '@anthropic-ai/sdk'
import { getSessionUser } from '@/lib/supabase/server'
import { checkRateLimit, rateLimitKey } from '@/lib/server/rateLimit'
import { requestIp } from '@/lib/server/siteOrigin'
import { SUGGEST_SYSTEM, cleanSuggestText, parseSuggestions, suggestCandidates, suggestPrompt, suggestSchema, type TraitSuggestion } from '@/lib/known/traitSuggest'

const MODEL = 'claude-opus-5-5'
const RATE_WINDOW_SECONDS = 60 * 60
const RATE_MAX = 20

export type SuggestResult = { ok: true; suggestions: TraitSuggestion[] } | { ok: false; reason: 'empty' | 'signed-out' | 'busy' | 'unavailable' }

export async function suggestTraits(text: string, active: string[]): Promise<SuggestResult> {
  const clean = cleanSuggestText(text)
  if (!clean) return { ok: false, reason: 'empty' }
  const user = await getSessionUser()
  if (!user) return { ok: false, reason: 'signed-out' }
  if (!(await checkRateLimit(rateLimitKey('trait-suggest', user.id, requestIp()), RATE_WINDOW_SECONDS, RATE_MAX))) return { ok: false, reason: 'busy' }
  if (!process.env.ANTHROPIC_API_KEY) return { ok: false, reason: 'unavailable' }

  const candidates = suggestCandidates()
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  try {
    const message = await anthropic.beta.messages.create({
      model: MODEL,
      max_tokens: 1024,
      betas: ['server-side-fallback-2026-06-01'],
      // On a refusal the API re-runs the request on the fallback model (the installed SDK has the array form only).
      fallbacks: [{ model: 'claude-opus-4-8' }],
      system: SUGGEST_SYSTEM,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: suggestSchema(candidates) } },
      messages: [{ role: 'user', content: suggestPrompt(clean, candidates) }],
    }, { timeout: 20_000, maxRetries: 1 })
    // A refusal or a cut-off answer may not match the schema.
    if (message.stop_reason === 'refusal' || message.stop_reason === 'max_tokens') return { ok: false, reason: 'unavailable' }
    const block = message.content.find((b) => b.type === 'text')
    return { ok: true, suggestions: parseSuggestions(block && block.type === 'text' ? block.text : '', candidates, active) }
  } catch (error) {
    // Never log the person's text; the status is enough.
    console.error('[trait-suggest] failed:', error instanceof Anthropic.APIError ? error.status : 'network')
    return { ok: false, reason: 'unavailable' }
  }
}
