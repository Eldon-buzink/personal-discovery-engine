import { test } from 'node:test'
import assert from 'node:assert/strict'
import { weekProgressLine } from './reviewCopy'

test('weekly line: the lean, against the report and the week before', () => {
  assert.equal(weekProgressLine('Assertiveness', ['high', 'high', 'mid'], 'high', ['high', 'high', 'low']), 'Most days you were Take-charge. That matches what your report found. Same as the week before.')
  assert.equal(weekProgressLine('Assertiveness', ['mid', 'mid', 'high'], 'high', ['high', 'high', 'mid']), 'Most days you were Poised. Your report found Take-charge, so this week leaned a little more Poised. The week before: Take-charge.')
  assert.equal(weekProgressLine('Assertiveness', ['low', 'low', 'mid'], 'high', []), 'Most days you were Receptive. Your report found Take-charge. This week leaned the other way.')
  assert.equal(weekProgressLine('Assertiveness', ['mid', 'mid', 'low'], null, []), 'Most days you were Poised.')
})

test('a split week names both sides; nothing logged says so', () => {
  assert.equal(weekProgressLine('Assertiveness', ['high', 'mid', 'high', 'mid'], 'high', []), 'Your days were split between Poised and Take-charge. Your report found Take-charge.')
  assert.equal(weekProgressLine('Assertiveness', ['high', 'mid', 'low'], null, []), 'Your days were spread across all three answers.')
  assert.equal(weekProgressLine('Assertiveness', [], 'high', []), 'No check-ins for this trait that week.')
})
