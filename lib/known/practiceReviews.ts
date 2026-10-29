/**
 * lib/known/practiceReviews.ts
 *
 * Reviews are feedback at the end of a period on how the days went for each
 * trait a person follows, compared with what their report found
 * (NEXT_PUBLIC_PRACTICE_DAILY). Until a period is over there is no review,
 * only when the next one arrives; checking in is what fills it.
 *
 *   week     the ISO week (Monday to Sunday) that just ended, ready on Monday,
 *            only if there were check-ins on WEEKLY_CHECKIN_FLOOR days of it.
 *   4 weeks  each full REPORT_WINDOW_WEEKS window since the practice began
 *            (the earliest open period), ready the day after it closes.
 *   quarter  the same with MILESTONE_WINDOW_DAYS.
 */

import { addDays, differenceInCalendarDays, format, startOfDay, startOfISOWeek, subWeeks } from 'date-fns'
import { MILESTONE_WINDOW_DAYS, REPORT_WINDOW_WEEKS, WEEKLY_CHECKIN_FLOOR } from './practiceConfig'
import { parseCheckInDate, weekKey } from './weekSummary'

export type ReviewTiming = 'week' | 'month' | 'quarter'

export const REVIEW_TITLES: Record<ReviewTiming, string> = {
  week: 'Weekly review',
  month: '4-week review',
  quarter: 'Quarter review',
}

/** A finished review: what it covers and where to read it. */
export interface FinishedReview {
  timing: ReviewTiming
  /** Stable id for "seen": week:2026-10-19, month:1, quarter:1. */
  key: string
  start: Date
  end: Date
  href: string
  label: string
}

export interface ReviewStatus {
  timing: ReviewTiming
  title: string
  /** The most recent finished review, if there is one. */
  latest: FinishedReview | null
  /** When the next one arrives. */
  nextOn: Date
  /** One line about the next one. */
  line: string
  /** For the visual: the period that is running now. */
  current: { start: Date; end: Date }
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const range = (a: Date, b: Date) => `${format(a, 'MMM d')} – ${format(b, 'MMM d')}`

/** Check-in days (any trait) within [start, end]. */
function daysIn(dates: string[], start: Date, end: Date): number {
  return new Set(dates.filter((d) => { const x = parseCheckInDate(d); return x >= start && x <= end })).size
}

export function practiceBegan(periodStarts: string[], now: Date = new Date()): Date {
  return periodStarts.length ? startOfDay(new Date(periodStarts.reduce((a, b) => (a < b ? a : b)))) : startOfDay(now)
}

export function weekStatus(periodStarts: string[], checkInDates: string[], now: Date = new Date()): ReviewStatus {
  const thisWeek = startOfISOWeek(now)
  const lastWeek = subWeeks(thisWeek, 1)
  const began = practiceBegan(periodStarts, now)
  const lastWeekCounted = addDays(lastWeek, 6) >= began && daysIn(checkInDates, lastWeek, addDays(lastWeek, 6)) >= WEEKLY_CHECKIN_FLOOR
  const latest: FinishedReview | null = lastWeekCounted
    ? { timing: 'week', key: `week:${weekKey(lastWeek)}`, start: lastWeek, end: addDays(lastWeek, 6), href: `/practice/review/week/${weekKey(lastWeek)}`, label: range(lastWeek, addDays(lastWeek, 6)) }
    : null
  const have = daysIn(checkInDates, thisWeek, now)
  const need = Math.max(0, WEEKLY_CHECKIN_FLOOR - have)
  const nextOn = addDays(thisWeek, 7)
  return {
    timing: 'week', title: REVIEW_TITLES.week, latest, nextOn, current: { start: thisWeek, end: addDays(thisWeek, 6) },
    line: need === 0
      ? `Your next review arrives on ${format(nextOn, 'EEEE MMM d')}.`
      : `Check in on ${plural(need, 'more day', 'more days')} this week to get your review on ${format(nextOn, 'EEEE')}.`,
  }
}

function windowStatus(timing: 'month' | 'quarter', length: number, periodStarts: string[], now: Date): ReviewStatus {
  const began = practiceBegan(periodStarts, now)
  const since = differenceInCalendarDays(startOfDay(now), began)
  const done = Math.floor(since / length)
  const latest: FinishedReview | null = done >= 1
    ? (() => {
      const start = addDays(began, (done - 1) * length), end = addDays(start, length - 1)
      return { timing, key: `${timing}:${done}`, start, end, href: timing === 'month' ? `/practice/review/month/${done}` : '/practice/quarterly', label: range(start, end) }
    })()
    : null
  const currentStart = addDays(began, done * length)
  const nextOn = addDays(currentStart, length)
  const left = differenceInCalendarDays(nextOn, startOfDay(now))
  return {
    timing, title: REVIEW_TITLES[timing], latest, nextOn, current: { start: currentStart, end: addDays(nextOn, -1) },
    line: `Your ${latest ? 'next ' : ''}${timing === 'month' ? '4-week' : 'quarter'} review arrives in ${plural(left, 'day', 'days')}, on ${format(nextOn, 'MMM d')}.`,
  }
}

export function reviewStatuses(periodStarts: string[], checkInDates: string[], now: Date = new Date()): ReviewStatus[] {
  return [
    weekStatus(periodStarts, checkInDates, now),
    windowStatus('month', REPORT_WINDOW_WEEKS * 7, periodStarts, now),
    windowStatus('quarter', MILESTONE_WINDOW_DAYS, periodStarts, now),
  ]
}

/** The 4-week window n (1-based) since the practice began. */
export function monthWindow(periodStarts: string[], n: number, now: Date = new Date()): { start: Date; end: Date; finished: boolean } {
  const length = REPORT_WINDOW_WEEKS * 7
  const start = addDays(practiceBegan(periodStarts, now), (n - 1) * length)
  const end = addDays(start, length - 1)
  return { start, end, finished: startOfDay(now) > end }
}

// ── Seen ──────────────────────────────────────────────────────────────────────
// Which finished reviews this browser has opened, for the dot on the account
// icon. Per browser, like the practice home's first-visit note.

const SEEN_KEY = 'bearing_reviews_seen'

export function readSeenReviews(): Set<string> {
  try { const v = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]'); return new Set(Array.isArray(v) ? v : []) } catch { return new Set() }
}

export function markReviewSeen(key: string) {
  try { const s = readSeenReviews(); s.add(key); localStorage.setItem(SEEN_KEY, JSON.stringify(Array.from(s).slice(-50))) } catch {}
}

/** Finished reviews not yet opened in this browser, newest first. */
export function unseenReviews(statuses: ReviewStatus[], seen: Set<string>): FinishedReview[] {
  return statuses.map((s) => s.latest).filter((r): r is FinishedReview => !!r && !seen.has(r.key))
}
