// Practice feature flags. NEXT_PUBLIC_* values are inlined at build time.
// All default off: with a flag off, the practice behaves exactly as before.

/** One check-in for the day across all active traits (/practice/checkin). */
export const PRACTICE_DAILY = process.env.NEXT_PUBLIC_PRACTICE_DAILY === '1'

/** The review as insight on the week and 4-week review pages (components/known/practice/InsightReview.tsx). */
export const PRACTICE_INSIGHT = process.env.NEXT_PUBLIC_PRACTICE_INSIGHT === '1'
