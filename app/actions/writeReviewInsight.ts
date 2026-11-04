'use server'

// A review's insight in words (lib/known/reviewWriter.ts): the facts the
// code found, the person's notes and noticed lines, one research note. Signed
// in only, rate limited; nothing sent is stored or logged. One retry when the
// reply breaks the copy rules; then null, and the page shows the plain fact
// lines instead.

import Anthropic from '@anthropic-ai/sdk'
import { getSessionUser } from '@/lib/supabase/server'
import { checkRateLimit, rateLimitKey } from '@/lib/server/rateLimit'
import { requestIp } from '@/lib/server/siteOrigin'
import { WRITER_SCHEMA, WRITER_SYSTEM, checkInsight, writerPrompt, type Insight, type WriterInput } from '@/lib/known/reviewWriter'

const MODEL = 'claude-opus-5-5'
const RATE_WINDOW_SECONDS = 60 * 60
const RATE_MAX = 40

export async function writeReviewInsight(input: WriterInput): Promise<Insight | null> {
  const user = await getSessionUser()
  if (!user || !process.env.ANTHROPIC_API_KEY) return null
  if (!(await checkRateLimit(rateLimitKey('review-insight', user.id, requestIp()), RATE_WINDOW_SECONDS, RATE_MAX))) return null
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const message = await anthropic.beta.messages.create({
        model: MODEL,
        max_tokens: 2048,
        betas: ['server-side-fallback-2026-06-01'],
        // On a refusal the API re-runs the request on the fallback model (the installed SDK has the array form only).
        fallbacks: [{ model: 'claude-opus-4-8' }],
        system: WRITER_SYSTEM,
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: WRITER_SCHEMA } },
        messages: [{ role: 'user', content: writerPrompt(input) }],
      }, { timeout: 30_000, maxRetries: 1 })
      // A refusal or a cut-off answer may not match the schema.
      if (message.stop_reason === 'refusal' || message.stop_reason === 'max_tokens') continue
      const block = message.content.find((b) => b.type === 'text')
      const checked = checkInsight(block && block.type === 'text' ? block.text : '', input.suggest)
      if (checked.ok) return checked.insight
      console.error('[review-insight] rejected:', checked.reason)
    } catch (error) {
      // Never log the notes; the status is enough.
      console.error('[review-insight] failed:', error instanceof Anthropic.APIError ? error.status : 'network')
      return null
    }
  }
  return null
}
