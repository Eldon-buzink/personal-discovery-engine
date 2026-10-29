import { test } from 'node:test'
import assert from 'node:assert/strict'
import { monthWindow, reviewStatuses, unseenReviews, weekStatus } from './practiceReviews'

const now = new Date(2026, 9, 28, 18) // Wednesday 28 October
const began = ['2026-09-24T09:00:00']

test('weekly review: last week, only with 3 check-in days; next one on Monday', () => {
  const w = weekStatus(began, ['2026-10-19', '2026-10-21', '2026-10-24', '2026-10-27'], now)
  assert.equal(w.latest?.href, '/practice/review/week/2026-10-19')
  assert.equal(w.line, 'Check in on 2 more days this week to get your review on Monday.')
  assert.equal(weekStatus(began, ['2026-10-19', '2026-10-21'], now).latest, null)
  const full = weekStatus(began, ['2026-10-26', '2026-10-27', '2026-10-28'], now)
  assert.equal(full.line, 'Your next review arrives on Monday Nov 2.')
})

test('4 weeks and quarter: finished windows since the start, and the next date', () => {
  const [, month, quarter] = reviewStatuses(began, [], now)
  assert.equal(month.latest?.href, '/practice/review/month/1')
  assert.equal(month.latest?.label, 'Sep 24 – Oct 21')
  assert.equal(month.line, 'Your next 4-week review arrives in 22 days, on Nov 19.')
  assert.equal(quarter.latest, null)
  assert.equal(quarter.line, 'Your quarter review arrives in 56 days, on Dec 23.')
  assert.equal(monthWindow(began, 1, now).finished, true)
  assert.equal(monthWindow(began, 2, now).finished, false)
})

test('unseen: finished reviews not opened yet', () => {
  const s = reviewStatuses(began, ['2026-10-19', '2026-10-21', '2026-10-24'], now)
  assert.deepEqual(unseenReviews(s, new Set()).map((r) => r.key), ['week:2026-10-19', 'month:1'])
  assert.deepEqual(unseenReviews(s, new Set(['month:1'])).map((r) => r.key), ['week:2026-10-19'])
})
