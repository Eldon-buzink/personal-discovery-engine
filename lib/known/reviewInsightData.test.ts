import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildInsightTraits, toDays, traitFactLines, weeksEnding, type StoredCheckIn } from './reviewInsightData'

const row = (id: string, date: string, option: string, note: string | null = null): StoredCheckIn => ({ facet_activation_id: id, check_in_date: date, response_option: option, note })
const date = (i: number) => new Date(Date.UTC(2026, 9, 5 + i)).toISOString().slice(0, 10) // Monday 2026-10-05 on
const local = (s: string) => new Date(`${s}T00:00:00`)

test('toDays: keeps low/mid/high only, sorted, with no tags', () => {
  const ds = toDays([row('a', date(2), 'high'), row('a', date(0), 'low'), row('a', date(1), 'maybe')])
  assert.deepEqual(ds.map((d) => [d.date, d.position]), [[date(0), 'low'], [date(2), 'high']])
  assert.deepEqual(ds[0].tags, [])
})

test('weeksEnding: 7-day blocks ending on the given day, oldest first', () => {
  const ds = toDays(Array.from({ length: 28 }, (_, i) => row('a', date(i), 'mid')))
  const weeks = weeksEnding(ds, local(date(27)), 4)
  assert.deepEqual(weeks.map((w) => w.length), [7, 7, 7, 7])
  assert.equal(weeks[0][0].date, date(0))
  assert.equal(weeks[3][6].date, date(27))
})

test('buildInsightTraits: the period, the month and the weeks per trait', () => {
  const rows = Array.from({ length: 28 }, (_, i) => row('a', date(i), i >= 21 ? 'high' : 'mid'))
  const [t] = buildInsightTraits([{ activationId: 'a', facetId: 'Activity Level' }], rows, () => 'Energized', () => 'mid', local(date(21)), local(date(27)))
  assert.equal(t.name, 'Energized')
  assert.equal(t.days.length, 7)
  assert.equal(t.month.length, 28)
  assert.equal(t.weeks4.length, 4)
  assert.equal(t.quarter.length, 13)
})

test('traitFactLines: no notes ever reach a fact', () => {
  const rows = Array.from({ length: 28 }, (_, i) => row('a', date(i), i % 7 === 4 ? 'low' : 'high', 'secret note'))
  const ts = buildInsightTraits([{ activationId: 'a', facetId: 'Activity Level' }], rows, () => 'Energized', () => 'mid', local(date(21)), local(date(27)))
  const lines = traitFactLines(ts[0], ts)
  assert.ok(lines.length > 0)
  assert.ok(lines.every((l) => !l.includes('secret')))
})
