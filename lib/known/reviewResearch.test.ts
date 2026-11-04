import { test } from 'node:test'
import assert from 'node:assert/strict'
import { RESEARCH, researchFor } from './reviewResearch'
import { CLUSTER_COLOURS, distinctColours } from './blobColour'

test('research: picked by the pattern and the trait group, else day-to-day variation; plain, sourced, not yet verified', () => {
  assert.equal(researchFor('Activity Level', 'people').id, 'people-energy')
  assert.equal(researchFor('Anxiety', 'rest').id, 'rest-detach')
  assert.equal(researchFor('Self-Discipline', null).id, 'variation')
  assert.equal(researchFor('Orderliness', 'people').id, 'variation')
  for (const n of Object.values(RESEARCH)) {
    assert.ok(n.source && /\d{4}/.test(n.source), n.id)
    assert.ok(!/[—–]/.test(n.text), n.id)
    assert.equal(n.verified, false)
  }
})

test('two traits from one group never get the same colour', () => {
  const c = CLUSTER_COLOURS.Conscientiousness
  const m = distinctColours([{ facet: 'Self-Discipline', base: c }, { facet: 'Orderliness', base: c }, { facet: 'Dutifulness', base: c }, { facet: 'Activity Level', base: CLUSTER_COLOURS.Extraversion }])
  assert.deepEqual(m.get('Self-Discipline'), c)
  assert.deepEqual(m.get('Activity Level'), CLUSTER_COLOURS.Extraversion)
  const keys = Array.from(m.values()).map((x) => x.join('-'))
  assert.equal(new Set(keys).size, 4)
  assert.equal(m.get('Orderliness')![0], (c[0] + 22) % 360)
  assert.equal(m.get('Dutifulness')![0], c[0] - 22)
})
