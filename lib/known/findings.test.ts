import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FINDING_RULE, MORE_CAP, PROPOSED_RULE, collecting, detectFindings, fisherUpper, headline, type CheckDay, type Tag } from './findings'
import type { Position } from './reviewRules'

// Days from Monday 2026-10-05 on, one per index.
const day = (i: number, position: Position, tags: Tag[] = []): CheckDay => ({ date: new Date(Date.UTC(2026, 9, 5 + i)).toISOString().slice(0, 10), position, tags })
const many = (from: number, n: number, position: Position, tags: Tag[]) => Array.from({ length: n }, (_, i) => day(from + i, position, tags))

test('the rule constants', () => {
  assert.deepEqual({ ...FINDING_RULE, pairs: undefined }, { minDays: 3, minGap: 0.5, majority: true, maxP: 0.005, minWeeks: 1, pairs: undefined })
  assert.deepEqual(FINDING_RULE.pairs, [['people', 'alone'], ['work', 'rest']])
  assert.equal(MORE_CAP, 2)
})

test('the exact check: the hypergeometric upper tail', () => {
  assert.ok(Math.abs(fisherUpper(5, 6, 1, 5) - 31 / 462) < 1e-9)
  assert.ok(Math.abs(fisherUpper(3, 3, 0, 3) - 1 / 20) < 1e-9)
  assert.ok(Math.abs(fisherUpper(0, 3, 3, 3) - 1) < 1e-9)
})

test('a strong month contrast passes; the same split with fewer days does not', () => {
  const strong = [...many(0, 8, 'high', ['people']), day(8, 'mid', ['people']), ...many(9, 7, 'low', ['alone']), day(16, 'high', ['alone'])]
  const h = headline(detectFindings(strong)).headline
  assert.ok(h)
  assert.equal(h.kind, 'tag-vs-tag')
  // Either side of the same contrast: People mostly high (8 of 9 against 1 of 8), or Time alone mostly low (7 of 8 against 0 of 9).
  assert.deepEqual([h.a, h.b].sort(), ['alone', 'people'])
  assert.ok((h.a === 'people' && h.answer === 'high') || (h.a === 'alone' && h.answer === 'low'))
  const small = [...many(0, 5, 'high', ['people']), day(5, 'mid', ['people']), ...many(6, 4, 'low', ['alone']), day(10, 'high', ['alone'])] // 5 of 6 against 1 of 5
  assert.equal(detectFindings(small).length, 0)
  assert.ok(detectFindings(small, PROPOSED_RULE).length > 0) // the proposed rule would have shown it
})

test('minimum days per group, majority, and the gap', () => {
  assert.equal(detectFindings([...many(0, 2, 'high', ['people']), ...many(2, 9, 'low', [])]).length, 0) // only 2 with the tag
  const noMajority = [...many(0, 5, 'high', ['people']), ...many(5, 6, 'mid', ['people']), ...many(11, 12, 'low', [])] // 5 of 11 is not more than half
  assert.equal(detectFindings(noMajority).filter((f) => f.answer === 'high' && f.a === 'people').length, 0)
})

test('"other" never produces a finding; days with both tags are left out of tag vs tag', () => {
  assert.equal(detectFindings([...many(0, 9, 'high', ['other']), ...many(9, 9, 'low', [])]).length, 0)
  const both = [...many(0, 9, 'high', ['people', 'alone']), ...many(9, 9, 'low', [])]
  assert.equal(detectFindings(both).filter((f) => f.kind === 'tag-vs-tag').length, 0)
})

test('a flat mix and no tags give nothing; collecting counts what is missing', () => {
  const flat = Array.from({ length: 21 }, (_, i) => day(i, (['low', 'mid', 'high'] as Position[])[i % 3], i % 2 ? ['people'] : ['alone']))
  assert.equal(detectFindings(flat).length, 0)
  assert.equal(detectFindings(many(0, 20, 'high', [])).length, 0)
  assert.deepEqual(collecting([day(0, 'mid', ['people']), day(1, 'mid', []), day(2, 'high', [])], 'people'), { withTag: 1, without: 2, need: 3 })
})

test('one headline by strength of evidence, ties by gap then days, at most two more', () => {
  const data = [
    ...many(0, 10, 'high', ['people']), ...many(10, 9, 'low', ['alone']),
    ...many(19, 6, 'high', ['work']), ...many(25, 6, 'low', ['rest']),
  ]
  const { headline: h, more } = headline(detectFindings(data))
  assert.ok(h)
  assert.ok(more.length <= MORE_CAP)
  const pairs = [h, ...more].map((f) => [f.a, f.b].sort().join('|'))
  assert.equal(new Set(pairs).size, pairs.length) // one contrast, one finding
  const all = detectFindings(data)
  for (let i = 1; i < all.length; i++) assert.ok(all[i - 1].p <= all[i].p)
})

test('the same days under other names are one finding', () => {
  // Every day is tagged Work or Rest: Rest against Work, Rest against other days and other days against Work are the same contrast.
  const data = [...many(0, 10, 'high', ['work']), ...many(10, 8, 'low', ['rest'])]
  assert.ok(detectFindings(data).length > 2)
  const { headline: h, more } = headline(detectFindings(data))
  assert.ok(h)
  assert.equal(h.kind, 'tag-vs-tag')
  assert.equal(more.length, 0)
})

test('the Rest tag and "every other day" are never confused', () => {
  const data = [...many(0, 9, 'high', ['work']), ...many(9, 9, 'low', ['rest'])]
  const found = detectFindings(data)
  assert.ok(found.some((f) => f.kind === 'tag-vs-tag' && [f.a, f.b].includes('rest')))
  for (const f of found) {
    if (f.a === 'others' || f.b === 'others') assert.equal(f.kind, 'tag-vs-rest')
    else assert.equal(f.kind, 'tag-vs-tag')
  }
})
