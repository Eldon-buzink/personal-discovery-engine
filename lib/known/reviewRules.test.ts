import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  COOCCUR_MIN_DAYS, MOSTLY_MIN_RATIO, SUSTAINED_MIN_WEEKS,
  cooccurrence, isMostly, mostCommon, reflectionLine, relativeToReport, standoutDays, standoutTagLine, sustained, sustainedLine, weekResultLine,
  type Day, type Position,
} from './reviewRules'

const P = (...ps: Position[]) => ps.map((position) => ({ position }))
const WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const days = (ps: Position[], extra: Partial<Day>[] = []): Day[] => ps.map((position, i) => ({ date: `2026-10-${19 + i}`, weekday: WD[i], position, ...extra[i] }))

test('mostly: more than half and at least twice the next', () => {
  assert.equal(MOSTLY_MIN_RATIO, 2)
  assert.equal(isMostly(P('mid', 'mid', 'high')), 'mid')
  assert.equal(isMostly(P(...Array(8).fill('mid'), ...Array(7).fill('high'), 'low', 'low', 'low')), null) // 8 vs 7 of 18
  assert.equal(isMostly(P('mid', 'mid', 'mid', 'high', 'high')), null) // 3 vs 2
  assert.equal(isMostly(P('mid', 'high')), null)
  assert.equal(mostCommon(P('mid', 'high')), null)
})

test('standout days differ from the single most common position; the week line and question', () => {
  const week = days(['mid', 'high', 'mid', 'high', 'mid', 'mid'])
  assert.deepEqual(standoutDays(week).map((d) => d.weekday), ['Tuesday', 'Thursday'])
  assert.equal(weekResultLine('Anxiety', week), 'Mostly Alert this week. Tuesday and Thursday were Watchful.')
  assert.equal(reflectionLine('Anxiety', week), 'Tuesday and Thursday were your Watchful days. What was different on those days?')
  assert.equal(weekResultLine('Activity Level', days(['low', 'mid', 'high', 'low', 'mid', 'high'])), 'A mix this week: 2 Measured, 2 Active and 2 Energized.')
  assert.equal(reflectionLine('Activity Level', days(['low', 'mid', 'high'])), null)
  assert.equal(weekResultLine('Anxiety', days(['mid', 'mid', 'mid'])), 'Mostly Alert this week.')
})

test('tags on the standout days are counted, not explained', () => {
  const week = days(['mid', 'high', 'mid', 'high', 'mid'], [{}, { tags: ['work'] }, {}, { tags: ['work', 'people'] }])
  assert.equal(standoutTagLine(week, (t) => t), 'Both of those days were tagged work.')
  assert.equal(standoutTagLine(days(['mid', 'high', 'mid', 'high', 'mid'], [{}, { tags: ['work'] }, {}, {}]), (t) => t), null)
})

test('co-occurrence needs at least 3 days and more than half of that position', () => {
  assert.equal(COOCCUR_MIN_DAYS, 3)
  const month = days(['high', 'high', 'high', 'high', 'mid', 'high', 'high', 'high'], [{ tags: ['work'] }, { tags: ['work'] }, { tags: ['work'] }, { tags: ['work'] }, { tags: ['work'] }, { tags: ['work'] }, {}, {}])
  assert.deepEqual(cooccurrence(month, 'high'), { tag: 'work', withTag: 5, total: 7 })
  assert.equal(cooccurrence(days(['high', 'high'], [{ tags: ['work'] }, { tags: ['work'] }]), 'high'), null) // only 2
  assert.equal(cooccurrence(days(['high', 'high', 'high', 'high', 'high', 'high'], [{ tags: ['work'] }, { tags: ['work'] }, { tags: ['work'] }]), 'high'), null) // 3 of 6 is not more than half
})

test('direction against the report in plain words', () => {
  assert.equal(relativeToReport('Activity Level', 'mid', 'high'), 'A step toward the middle from your report (Energized).')
  assert.equal(relativeToReport('Activity Level', 'high', 'mid'), 'A step toward Energized from your report (Active).')
  assert.equal(relativeToReport('Activity Level', 'low', 'high'), 'The other end from your report (Energized).')
  assert.equal(relativeToReport('Activity Level', 'high', 'high'), 'The same as your report (Energized).')
  assert.equal(relativeToReport('Activity Level', 'high', null), null)
})

test('a sustained direction needs 3 completed weeks in a row; a thin week breaks it', () => {
  assert.equal(SUSTAINED_MIN_WEEKS, 3)
  const w = (...ps: Position[]) => P(...ps)
  assert.deepEqual(sustained([w('mid', 'mid', 'mid'), w('high', 'high', 'mid'), w('high', 'high', 'high'), w('high', 'mid', 'high')]), { position: 'high', weeks: 3 })
  assert.equal(sustained([w('high', 'high', 'high'), w('high', 'high', 'mid')]), null)
  assert.equal(sustained([w('high', 'high', 'high'), w('high', 'high'), w('high', 'high', 'high'), w('high', 'high', 'high')]), null)
  assert.equal(sustainedLine('Anxiety', { position: 'high', weeks: 3 }), 'For the last 3 weeks, your most common answer was Watchful.')
})
