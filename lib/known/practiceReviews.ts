/**
 * lib/known/practiceReviews.ts
 *
 * One review per timing across every trait a person follows
 * (NEXT_PUBLIC_PRACTICE_DAILY): this week, the 4 weeks, the quarter. Each
 * review splits by trait inside; this decides when each is ready and how far
 * off it is, so the practice home can say so.
 *
 *   week     ready once there are check-ins on WEEKLY_CHECKIN_FLOOR days this
 *            ISO week (any trait), the same floor as the weekly read.
 *   4 weeks  ready once REPORT_WINDOW_WEEKS have passed since the practice
 *            began (the earliest open period); rolling after that.
 *   quarter  ready once MILESTONE_WINDOW_DAYS have passed since it began.
 */

import { addDays, differenceInCalendarDays, format, startOfDay, startOfISOWeek } from 'date-fns'
import { MILESTONE_WINDOW_DAYS, REPORT_WINDOW_WEEKS, WEEKLY_CHECKIN_FLOOR } from './practiceConfig'
import { parseCheckInDate } from './weekSummary'

export type ReviewTiming = 'week' | 'month' | 'quarter'

export interface ReviewStatus {
  timing: ReviewTiming
  title: string
  ready: boolean
  /** One line: what is in it when ready, or how far off it is. */
  line: string
  /** 4 weeks and quarter: from when the practice began to the day it is ready. */
  span?: { start: Date; end: Date }
}

export const REVIEW_TITLES: Record<ReviewTiming, string> = {
  week: "This week's review",
  month: 'Your 4-week review',
  quarter: 'Your quarter review',
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export function reviewStatuses(periodStarts: string[], checkInDates: string[], now: Date = new Date()): ReviewStatus[] {
  const weekStart = startOfISOWeek(now)
  const days = new Set(checkInDates.filter((d) => parseCheckInDate(d) >= weekStart && parseCheckInDate(d) <= now).map((d) => d))
  const have = days.size
  const need = Math.max(0, WEEKLY_CHECKIN_FLOOR - have)
  const week: ReviewStatus = {
    timing: 'week', title: REVIEW_TITLES.week, ready: need === 0,
    line: need === 0
      ? `Ready. ${plural(have, 'check-in day', 'check-in days')} this week so far.`
      : `${have} of ${WEEKLY_CHECKIN_FLOOR} check-in days this week. ${plural(need, 'more day', 'more days')} for this week's review.`,
  }

  const began = periodStarts.length ? startOfDay(new Date(periodStarts.reduce((a, b) => (a < b ? a : b)))) : startOfDay(now)
  const since = differenceInCalendarDays(now, began)
  const countdown = (timing: 'month' | 'quarter', length: number): ReviewStatus => {
    const left = length - since
    const span = { start: began, end: addDays(began, length) }
    return left <= 0
      ? { timing, title: REVIEW_TITLES[timing], ready: true, span, line: timing === 'month' ? 'Ready. Your last 4 weeks, trait by trait.' : 'Ready. Your last 90 days, trait by trait.' }
      : { timing, title: REVIEW_TITLES[timing], ready: false, span, line: `Ready in ${plural(left, 'day', 'days')}, on ${format(span.end, 'MMM d')}.` }
  }
  return [week, countdown('month', REPORT_WINDOW_WEEKS * 7), countdown('quarter', MILESTONE_WINDOW_DAYS)]
}
