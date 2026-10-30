import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EXPERIMENT_EXCLUDED_FACETS, EXPERIMENT_LIBRARY, experimentsAllowed, optionsFor } from './experimentLibrary'
import { TRAIT_WORDS } from './scoring'

test('only approved options are offered; every seed is still a draft', () => {
  assert.ok(EXPERIMENT_LIBRARY.every((o) => o.status === 'draft'))
  assert.deepEqual(optionsFor('Activity Level', 'high', 'people'), [])
})

test('exact match first, then the trait fallback; at most 3', () => {
  const o = optionsFor('Activity Level', 'high', 'people', { includeDrafts: true })
  assert.deepEqual(o.map((x) => x.id), ['activity-high-people-1', 'activity-any-any-1'])
  assert.deepEqual(optionsFor('Activity Level', 'mid', 'work', { includeDrafts: true }).map((x) => x.id), ['activity-any-any-1'])
})

test('the Emotional range cluster gets no experiment offers', () => {
  assert.deepEqual([...EXPERIMENT_EXCLUDED_FACETS], ['Anxiety', 'Anger', 'Depression', 'Self-Consciousness', 'Immoderation', 'Vulnerability'])
  assert.equal(experimentsAllowed('Anxiety'), false)
  assert.deepEqual(optionsFor('Anxiety', 'high', 'work', { includeDrafts: true }), [])
})

test('seeds are well formed: real traits, unique ids, a first-person plan, no dashes', () => {
  const ids = EXPERIMENT_LIBRARY.map((o) => o.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const o of EXPERIMENT_LIBRARY) {
    assert.ok(o.facet in TRAIT_WORDS, o.facet)
    assert.ok(/^If /.test(o.if) && /^then I will /.test(o.then), o.id) // the situation, then a first-person plan
    assert.ok(!/—|–/.test(o.if + o.then), o.id)
  }
})
