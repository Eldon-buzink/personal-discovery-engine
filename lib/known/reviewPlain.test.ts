import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TRAIT_WORDS } from './scoring'
import type { CheckDay, Finding, Tag } from './findings'
import type { Position } from './reviewRules'
import { TRAIT_PLAIN, levelOf, plainFinding, plainHeadline, plainSustained, plainTagLine, shiftFromReport } from './reviewPlain'

const P = (...ps: Position[]) => ps.map((position) => ({ position }))
const D = (ps: Position[], tags: Tag[][]): CheckDay[] => ps.map((position, i) => ({ date: `2026-10-${10 + i}`, position, tags: tags[i] ?? [] }))

test('every trait has both directions, plain and without dashes', () => {
  assert.deepEqual(Object.keys(TRAIT_PLAIN).sort(), Object.keys(TRAIT_WORDS).sort())
  for (const [f, p] of Object.entries(TRAIT_PLAIN)) {
    assert.ok(p.lower && p.higher && p.lower !== p.higher, f)
    assert.ok(!/[—–]/.test(p.lower + p.higher), f)
  }
})

test('level and shift from the report', () => {
  assert.equal(levelOf(P('low', 'high')), 1)
  assert.equal(shiftFromReport(P('high', 'mid', 'mid', 'mid', 'mid', 'high', 'low'), 'high'), -1) // 8/7 against 2
  assert.equal(shiftFromReport(P('mid', 'mid', 'high'), 'mid'), 0) // 1.33 against 1
  assert.equal(shiftFromReport(P('high', 'high', 'mid'), 'mid'), 1)
  assert.equal(shiftFromReport([], 'mid'), null)
  assert.equal(shiftFromReport(P('mid'), null), null)
})

test('headline', () => {
  assert.equal(plainHeadline('Activity Level', P('high', 'mid', 'mid', 'mid', 'mid', 'high', 'low'), 'high'), 'This week was slower than your report suggests.')
  assert.equal(plainHeadline('Self-Discipline', P('mid', 'mid', 'high', 'low', 'mid'), 'mid'), 'This week was much like your report.')
  assert.equal(plainHeadline('Anxiety', P('high', 'high', 'high'), 'mid', 'month'), 'This month was more on edge than your report suggests.')
  assert.equal(plainHeadline('Anxiety', P('high'), null), null)
})

test('tag line: the biggest gap, pairs before a tag against the rest, enough days in each', () => {
  const week = D(['mid', 'high', 'mid', 'mid', 'mid', 'high', 'low'], [['work'], ['people', 'work'], ['work'], ['alone', 'work'], ['work'], ['people', 'rest'], ['alone', 'rest']])
  assert.equal(plainTagLine('Activity Level', week), 'Days with people were busier than days alone.')
  assert.equal(plainTagLine('Activity Level', D(['high', 'low'], [['people'], ['alone']])), null) // 1 day each
  assert.equal(plainTagLine('Activity Level', D(['mid', 'mid', 'mid', 'mid'], [['people'], ['people'], ['alone'], ['alone']])), null) // no gap
  assert.equal(plainTagLine('Anxiety', D(['mid', 'mid', 'high', 'high'], [['rest'], ['rest'], ['work'], ['work']]), 'tend to be'), 'Work days tend to be more on edge than rest days.')
})

test('finding and sustained', () => {
  const ds = D(['high', 'high', 'high', 'mid', 'mid', 'mid'], [['people'], ['people'], ['people'], [], [], []])
  const f = { kind: 'tag-vs-rest', a: 'people', b: 'others', answer: 'high' } as Finding
  assert.equal(plainFinding('Activity Level', f, ds), 'Days with people tend to be busier than other days.')
  const lower = [P('mid', 'mid', 'mid'), P('mid', 'low', 'mid'), P('mid', 'mid', 'high'), P('mid', 'mid', 'mid')]
  assert.equal(plainSustained(lower, 'high'), 'It has been that way every week this month.')
  assert.equal(plainSustained([P('mid', 'mid', 'mid'), P('high', 'high', 'high'), P('mid', 'mid', 'mid'), P('mid', 'mid', 'mid')], 'high'), null)
  assert.equal(plainSustained(lower, 'mid'), null) // like the report
})
