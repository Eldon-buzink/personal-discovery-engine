import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AFFIRMATIONS, affirmationFor, affirmationIndex } from './affirmations'
import { TRAIT_WORDS } from './scoring'

test('a line for every facet and direction, in plain house style', () => {
  assert.deepEqual(Object.keys(AFFIRMATIONS).sort(), Object.keys(TRAIT_WORDS).sort())
  for (const [facet, set] of Object.entries(AFFIRMATIONS)) {
    for (const d of ['low', 'mid', 'high'] as const) {
      const line = set[d]
      assert.ok(line && line.length <= 110, `${facet} ${d} too long`)
      assert.ok(!/—|–/.test(line), `${facet} ${d} has a dash`)
      assert.ok(!/\bnot\b[^.]*,\s*it'?s\b/i.test(line), `${facet} ${d} uses "not X, it's Y"`)
    }
  }
})

test('one trait a day in turn; unknown direction falls back to the middle line', () => {
  const a = affirmationIndex(4, new Date(2026, 9, 28)), b = affirmationIndex(4, new Date(2026, 9, 29))
  assert.equal((a + 1) % 4, b)
  assert.equal(affirmationFor('Trust', null), AFFIRMATIONS.Trust.mid)
  assert.equal(affirmationFor('Unknown', 'high'), null)
})
