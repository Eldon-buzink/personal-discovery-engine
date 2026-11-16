/**
 * lib/known/reviewNotice.ts
 *
 * The practice home's daily line (owner, 2026-11-16): the "Notice" from the
 * latest review of that trait, so the review carries into the days after
 * it. Kept in this browser when a trait's review insight is shown
 * (components/known/practice/InsightReview.tsx); a newer review replaces an
 * older one. Before the first review, or in another browser, the home falls
 * back to the fixed affirmation (lib/known/affirmations.ts).
 */

const KEY = 'bearing_review_notices'

export interface SavedNotice { notice: string; end: string }

function readAll(): Record<string, SavedNotice> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {} } catch { return {} }
}

/** Keep `notice` for `facet` unless a newer review (later `end`, yyyy-MM-dd) already gave one. */
export function saveNotice(facet: string, notice: string, end: string): void {
  if (!notice.trim()) return
  const all = readAll()
  if (all[facet] && all[facet].end > end) return
  all[facet] = { notice: notice.trim(), end }
  try { localStorage.setItem(KEY, JSON.stringify(all)) } catch {}
}

export function readNotice(facet: string): SavedNotice | null {
  return readAll()[facet] ?? null
}
