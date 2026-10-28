import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dailyRows, dailyUnlocks, type DailyAnswer, type DailyItem } from './dailyCheckIn'

const item = (id: string, checkIns: DailyItem['checkIns'] = [], started = '2026-10-26T09:00:00.000Z'): DailyItem => ({ activationId: id, facetId: `F${id}`, periodStartedAt: started, checkIns })

test('one row per answered trait, unanswered left out, empty notes saved as null', () => {
  const answers = new Map<string, DailyAnswer>([['a', { option: 'high', note: '  ' }], ['c', { option: 'low', note: ' Long day. ' }]])
  assert.deepEqual(dailyRows([item('a'), item('b'), item('c')], answers, 'u1', '2026-10-28'), [
    { user_id: 'u1', facet_activation_id: 'a', check_in_date: '2026-10-28', response_option: 'high', note: null },
    { user_id: 'u1', facet_activation_id: 'c', check_in_date: '2026-10-28', response_option: 'low', note: 'Long day.' },
  ])
})

test('the third check-in of a first week unlocks the first picture (the bigger milestone); editing today never does', () => {
  const now = new Date('2026-10-28T18:00:00')
  const two = [{ check_in_date: '2026-10-26', response_option: 'mid' }, { check_in_date: '2026-10-27', response_option: 'high' }]
  const answers = new Map<string, DailyAnswer>([['a', { option: 'high', note: '' }], ['b', { option: 'high', note: '' }]])
  const got = dailyUnlocks([item('a', two), item('b', [...two, { check_in_date: '2026-10-28', response_option: 'low' }])], answers, '2026-10-28', now)
  assert.deepEqual(got.map((u) => [u.activationId, u.moment]), [['a', 'first_picture']])
})
