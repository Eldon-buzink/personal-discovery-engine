import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reviewStatuses } from './practiceReviews'

const now = new Date(2026, 9, 28, 18) // Wednesday 28 October

test('week: counts check-in days this week, across traits', () => {
  const [week] = reviewStatuses(['2026-10-26T09:00:00Z'], ['2026-10-26', '2026-10-26', '2026-10-27', '2026-10-19'], now)
  assert.equal(week.ready, false)
  assert.equal(week.line, "2 of 3 check-in days this week. 1 more day for this week's review.")
  const [ready] = reviewStatuses(['2026-10-26T09:00:00Z'], ['2026-10-26', '2026-10-27', '2026-10-28'], now)
  assert.equal(ready.ready, true)
})

test('4 weeks and quarter count down from the earliest start', () => {
  const [, month, quarter] = reviewStatuses(['2026-10-20T09:00:00Z', '2026-09-30T09:00:00Z'], [], now)
  assert.equal(month.ready, true)
  assert.equal(quarter.ready, false)
  assert.equal(quarter.line, 'Ready in 62 days, on Dec 29.')
  const [, fresh] = reviewStatuses([new Date(2026, 9, 28, 9).toISOString()], [], now)
  assert.equal(fresh.line, 'Ready in 28 days, on Nov 25.')
})
