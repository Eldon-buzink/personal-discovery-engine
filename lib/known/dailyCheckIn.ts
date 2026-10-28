/**
 * lib/known/dailyCheckIn.ts
 *
 * One check-in for the day across every active trait
 * (NEXT_PUBLIC_PRACTICE_DAILY), instead of opening each trait on its own.
 * Storage is unchanged: still one check_ins row per trait per day (unique on
 * facet_activation_id + check_in_date), so every report, stage and weekly read
 * keeps working as it is. A trait left unanswered today writes nothing, the
 * same as "Skip today" on the single-trait screen.
 */

import { detectUnlockMoment, type UnlockMoment } from './checkInUnlock'
import type { CheckInForTrend } from './weekSummary'

export interface DailyItem {
  activationId: string
  facetId: string
  /** Start of the open activation period (unlock moments are measured from it). */
  periodStartedAt: string
  /** Every check-in so far for this activation, today's included if there is one. */
  checkIns: CheckInForTrend[]
}

export interface DailyAnswer { option: string; note: string }

export interface CheckInRow {
  user_id: string
  facet_activation_id: string
  check_in_date: string
  response_option: string
  note: string | null
}

/** The rows to upsert: one per answered trait, unanswered ones left out. */
export function dailyRows(items: DailyItem[], answers: Map<string, DailyAnswer>, userId: string, today: string): CheckInRow[] {
  return items.flatMap((i) => {
    const a = answers.get(i.activationId)
    if (!a?.option) return []
    return [{ user_id: userId, facet_activation_id: i.activationId, check_in_date: today, response_option: a.option, note: a.note.trim() || null }]
  })
}

/**
 * The milestone each answered trait crosses with today's check-in. Only a
 * new day's check-in can unlock anything (editing today's answer is not a
 * new data point), the same rule as the single-trait screen.
 */
export function dailyUnlocks(items: DailyItem[], answers: Map<string, DailyAnswer>, today: string, now: Date = new Date()): { activationId: string; facetId: string; moment: Exclude<UnlockMoment, null> }[] {
  return items.flatMap((i) => {
    const a = answers.get(i.activationId)
    if (!a?.option || i.checkIns.some((c) => c.check_in_date === today)) return []
    const moment = detectUnlockMoment(i.checkIns, [...i.checkIns, { check_in_date: today, response_option: a.option }], i.periodStartedAt, now)
    return moment ? [{ activationId: i.activationId, facetId: i.facetId, moment }] : []
  })
}
