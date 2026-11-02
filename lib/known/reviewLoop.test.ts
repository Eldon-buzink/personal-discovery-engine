import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { CheckDay, Finding, Tag } from './findings'
import type { Position } from './reviewRules'
import {
  MISSING_FOR_FINDING, captureLine, changeSentence, directionSentence, endCoincidence, experimentLine, findingSentence, fitSentence,
  heroTrait, movedLine, quarterFitSentence, rangeEnds, rangeSentence, sustainedLine, underMinimumLine,
} from './reviewLoop'

const D = (ps: Position[], tags: Tag[][] = [], notes: (string | null)[] = []): CheckDay[] => ps.map((position, i) => ({ date: `2026-10-${26 + i}`, position, tags: tags[i] ?? [], note: notes[i] ?? null }))
const P = (...ps: Position[]) => ps.map((position) => ({ position }))

test('range: several answers, one answer, ties low to high', () => {
  assert.equal(rangeSentence('Activity Level', P('mid', 'mid', 'mid', 'mid', 'high', 'high', 'low')), "You weren't one thing this week: Active on 4 days, Energized on 2, Measured on 1.")
  assert.equal(rangeSentence('Activity Level', P('mid', 'mid', 'mid')), 'Every check-in this week was Active.')
  assert.equal(rangeSentence('Activity Level', P('high', 'low', 'high', 'low')), "You weren't one thing this week: Measured on 2 days, Energized on 2.")
})

test('direction in plain words: matched, one step toward an end, the other end, no single answer, no report', () => {
  assert.equal(directionSentence('Activity Level', P('high', 'high', 'mid'), 'high'), 'Your report found Energized. This week matched it.')
  assert.equal(directionSentence('Activity Level', P('mid', 'mid', 'high'), 'high'), 'Your report found Energized. This week was one step toward Measured.')
  assert.equal(directionSentence('Activity Level', P('high', 'high', 'mid'), 'mid'), 'Your report found Active. This week was one step toward Energized.')
  assert.equal(directionSentence('Activity Level', P('low', 'low', 'mid'), 'high'), 'Your report found Energized. This week was at the other end, Measured.')
  assert.equal(directionSentence('Activity Level', P('low', 'high'), 'high'), 'Your report found Energized. This week had no single most common answer.')
  assert.equal(directionSentence('Activity Level', P('low', 'low', 'high'), null), null)
  for (const s of [directionSentence('Activity Level', P('mid', 'mid', 'high'), 'high')!]) assert.ok(!/leaned|a little more/.test(s))
})

test('hero trait: distance first, then range, then days, then practice order; under 3 days never', () => {
  const a = { facet: 'Activity Level', report: 'high' as Position, days: D(['mid', 'mid', 'mid', 'high']), order: 0 } // distance 1
  const b = { facet: 'Self-Discipline', report: 'mid' as Position, days: D(['low', 'low', 'low', 'mid', 'high']), order: 1 } // distance 1, range 3
  const c = { facet: 'Orderliness', report: 'mid' as Position, days: D(['high', 'high']), order: 2 } // under 3
  assert.equal(heroTrait([a, b, c])?.facet, 'Self-Discipline')
  const far = { facet: 'Intellect', report: 'high' as Position, days: D(['low', 'low', 'low']), order: 3 }
  assert.equal(heroTrait([a, b, far])?.facet, 'Intellect')
  assert.equal(heroTrait([c]), null)
})

test('the ends of the range and the coincidence line (a less common answer, at least 2 days, all sharing a tag)', () => {
  const week = D(['mid', 'high', 'mid', 'high', 'mid', 'mid'], [[], ['people'], [], ['people', 'work'], [], ['alone']])
  assert.deepEqual(rangeEnds(week), { low: 'mid', high: 'high' })
  assert.equal(endCoincidence('Activity Level', week), 'Both of your Energized days were tagged People.')
  assert.equal(endCoincidence('Activity Level', D(['mid', 'high', 'mid'], [[], ['people']])), null) // only 1 day
  // Your example: Active 4, Energized 2 (both People), Measured 1.
  assert.equal(endCoincidence('Activity Level', D(['mid', 'high', 'mid', 'mid', 'mid', 'high', 'low'], [['work'], ['people'], [], ['alone'], [], ['people', 'rest'], ['alone']])), 'Both of your Energized days were tagged People.')
  assert.equal(endCoincidence('Activity Level', D(['mid', 'high', 'low'], [['people'], ['people'], ['people']])), null) // no single most common answer
  assert.equal(endCoincidence('Activity Level', D(['mid', 'high', 'mid', 'high'], [[], ['people'], [], ['work']])), null) // tags differ
  assert.equal(rangeEnds(D(['mid', 'mid', 'mid'])), null)
})

test('system lines: under 3 days, the capture line only when tags would help', () => {
  assert.equal(underMinimumLine(1), 'A trait shows here once it has check-ins on 3 days of the week.')
  assert.equal(underMinimumLine(0), null)
  assert.equal(captureLine(D(['mid', 'mid', 'mid'], [['people'], [], ['other']])), 'Tag a few more days and your month review can compare them.')
  assert.equal(captureLine(D(['mid', 'mid'], [['people'], ['alone']])), null) // early in a month, but tagging every day
  assert.equal(captureLine(D(['mid', 'mid', 'mid', 'mid'], [['work'], ['work'], [], []])), null) // half
  assert.equal(captureLine([]), null)
})

test('month: the finding, does it fit, missing line, how it moved, experiment numbers', () => {
  const f = { kind: 'tag-vs-tag', a: 'people', b: 'alone', answer: 'high', aCount: 9, aTotal: 10, bCount: 1, bTotal: 9 } as Finding
  assert.equal(findingSentence('Activity Level', f), 'On People days you answered Energized on 9 of 10 days. On Time alone days, on 1 of 9.')
  assert.equal(findingSentence('Activity Level', { ...f, b: 'others' }), 'On People days you answered Energized on 9 of 10 days. On other days, on 1 of 9.')
  assert.equal(fitSentence('Activity Level', P('high', 'high', 'mid', 'high'), 'high'), 'You answered Energized, the word from your report, on 3 of 4 days.')
  assert.ok(MISSING_FOR_FINDING.startsWith('A comparison needs'))
  assert.equal(movedLine('Activity Level', [P('mid', 'mid', 'high'), P('high', 'high', 'mid'), P('mid', 'mid', 'mid'), P('mid', 'high', 'mid')]), 'Week by week: Active, Energized, Active, Active.')
  assert.equal(movedLine('Activity Level', [P('mid'), P('high', 'low', 'mid')]), 'Week by week: too few, mixed.')
  const three = [P('high', 'high', 'high'), P('mid', 'mid', 'high'), P('mid', 'mid', 'mid'), P('mid', 'mid', 'low')]
  assert.equal(sustainedLine('Activity Level', three, 'high'), 'Active came up most in each of the last 3 weeks. Your report found Energized.')
  assert.equal(sustainedLine('Activity Level', three, 'mid'), null) // the same as the report
  assert.equal(sustainedLine('Activity Level', three.slice(0, 3), 'high'), null) // only 2 weeks in a row
  assert.equal(experimentLine('Activity Level', 'high', ['high', 'high', 'high'], ['mid', 'low', 'high', 'mid']), 'On the 3 days you did it, 3 were Energized. On the 4 days you did not, 1 was.')
})

test('quarter: fit and change since the start', () => {
  assert.equal(quarterFitSentence('Activity Level', P('high', 'high', 'mid'), 'high'), 'Your quarter fits your report: Energized came up most.')
  assert.equal(quarterFitSentence('Activity Level', P('mid', 'mid', 'high'), 'high'), 'Your report found Energized. This quarter, Active came up most.')
  assert.equal(changeSentence('Activity Level', P('high', 'high', 'mid'), P('mid', 'mid', 'high')), 'In your first 4 weeks, Energized came up most. In your last 4 weeks, Active.')
  assert.equal(changeSentence('Activity Level', P('high', 'high'), P('high', 'mid', 'high')), 'Energized came up most at the start and at the end.')
})

test('no template uses dashes, "leaned", causes or the report word as a noun', () => {
  const all = [
    rangeSentence('Activity Level', P('mid', 'high', 'low', 'mid')), directionSentence('Activity Level', P('low', 'low'), 'high')!,
    fitSentence('Activity Level', P('high'), 'high'), MISSING_FOR_FINDING, movedLine('Activity Level', [P('mid', 'mid', 'mid')]),
  ]
  for (const s of all) assert.ok(!/—|–|leaned|because|makes you|leads to|Energized check-ins/.test(s), s)
})
