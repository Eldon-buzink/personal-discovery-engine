import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FINDING_RULE, PROPOSED_RULE } from './findings'
import { detectionRate, falseFindingRate } from './findingSim'

// Seeded, so the numbers are the same on every run.
test('shuffled data: the tuned rule shows a false finding in under 5% of reviews', () => {
  for (const w of ['week', 'month', 'quarter'] as const) {
    const rate = falseFindingRate(FINDING_RULE, w)
    assert.ok(rate < 0.05, `${w}: ${(rate * 100).toFixed(1)}%`)
  }
})

test('the proposed rule fails that bar (kept to show why the rule changed)', () => {
  assert.ok(falseFindingRate(PROPOSED_RULE, 'month') > 0.5)
})

test('a seeded People vs Time alone effect is still found most of the time over a quarter', () => {
  assert.ok(detectionRate(FINDING_RULE, 'quarter', 0.6) > 0.75)
})
