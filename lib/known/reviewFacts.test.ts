import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { CheckDay } from './findings'
import type { Position } from './reviewRules'
import { betweenFacts, factLine, factsFor, rankFacts, reportGapFact, trendFact, weekdayFacts } from './reviewFacts'

// Monday 2026-10-05 on, one per index.
const day = (i: number, position: Position): CheckDay => ({ date: new Date(Date.UTC(2026, 9, 5 + i)).toISOString().slice(0, 10), position, tags: [] })
const run = (ps: Position[], from = 0) => ps.map((p, i) => day(from + i, p))
const NAMES = { 'Activity Level': 'Energized', 'Self-Discipline': 'Steady' }

test('between: two traits on the same days, one fact per pair', () => {
  const act = run(['mid', 'high', 'mid', 'mid', 'mid', 'high', 'low', 'mid', 'high', 'mid'])
  const disc = run(['mid', 'high', 'mid', 'mid', 'low', 'high', 'mid', 'mid', 'high', 'mid'])
  const fs = betweenFacts([{ facet: 'Activity Level', name: 'Energized', report: 'high', days: act }, { facet: 'Self-Discipline', name: 'Steady', report: 'mid', days: disc }])
  assert.equal(fs.length, 1)
  const f = fs[0]
  assert.equal(f.kind, 'between')
  assert.equal(factLine(f, NAMES).startsWith('On the 3 days you were at “'), true)
  assert.deepEqual(factsFor('Self-Discipline', fs), fs)
  // Different days, no fact.
  assert.equal(betweenFacts([{ facet: 'Activity Level', name: 'E', report: 'high', days: act }, { facet: 'Self-Discipline', name: 'S', report: 'mid', days: run(['mid', 'mid', 'mid', 'mid', 'mid', 'mid', 'mid', 'mid', 'mid', 'mid']) }]).length, 0)
})

test('weekday: 3 of the last 4 at an answer that is not the usual one', () => {
  // Four weeks, Fridays (index 4, 11, 18, 25) low on three.
  const ds = Array.from({ length: 28 }, (_, i) => day(i, [4, 11, 25].includes(i) ? 'low' : 'mid'))
  const fs = weekdayFacts('Self-Discipline', ds)
  assert.equal(fs.length, 1)
  assert.equal(factLine(fs[0], NAMES), 'Fridays stand out: “I drifted, more than I stuck with it” on 3 of the last 4.')
  assert.equal(weekdayFacts('Self-Discipline', ds.filter((d, i) => i !== 25 && i !== 11)).length, 0)
  // Every one of those Fridays tagged Rest, and Rest already explains the pattern: nothing new.
  const rested = ds.map((d, i) => ([4, 11, 18, 25].includes(i) ? { ...d, tags: ['rest' as const] } : d))
  assert.equal(weekdayFacts('Self-Discipline', rested, 'rest').length, 0)
  assert.equal(weekdayFacts('Self-Discipline', rested, 'people').length, 1)
})

test('trend and the report gap', () => {
  const w = (ps: Position[]) => run(ps)
  assert.equal(trendFact('Activity Level', [w(['high', 'high', 'high']), w(['high', 'mid', 'high']), w(['mid', 'mid', 'high']), w(['mid', 'low', 'mid'])])?.kind, 'trend')
  assert.equal(factLine(trendFact('Activity Level', [w(['high', 'high', 'high']), w(['mid', 'high', 'mid']), w(['mid', 'mid', 'low'])])!, NAMES), 'Week by week it has gone down for 3 weeks running.')
  assert.equal(trendFact('Activity Level', [w(['mid', 'mid', 'mid']), w(['mid', 'mid', 'mid']), w(['mid', 'mid', 'mid'])]), null)
  const gap = reportGapFact('Activity Level', 'high', [w(['mid', 'mid', 'high']), w(['mid', 'mid', 'mid']), w(['mid', 'low', 'mid'])])
  assert.equal(factLine(gap!, NAMES), 'For 3 weeks running you were most often at “Steadily on the move”, where your report says “Go, go, go”.')
  assert.equal(reportGapFact('Activity Level', 'mid', [w(['mid', 'mid', 'high']), w(['mid', 'mid', 'mid']), w(['mid', 'low', 'mid'])]), null)
  assert.equal(rankFacts([gap!, { ...gap!, strength: 2 }])[0].strength, 2)
})
