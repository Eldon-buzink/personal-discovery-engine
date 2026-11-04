import { test } from 'node:test'
import assert from 'node:assert/strict'
import { WRITER_SCHEMA, checkInsight, writerPrompt } from './reviewWriter'

const ok = { headline: 'Your energy follows people more than your schedule.', body: 'Both busy days had people in them.', notice: 'Notice how you feel after time with people.', suggestion: 'You could plan one short moment with someone on a quiet day.' }

test('the prompt carries the facts, fences the notes, and the schema asks for four fields', () => {
  const p = writerPrompt({ period: 'week', trait: 'Energized', reportLine: 'Go, go, go', facts: ['A', 'B'], notes: [{ day: 'Tuesday', answer: 'Go, go, go', note: 'Lunch with the team.' }], noticed: ['I have more energy on days I see people.'], research: 'People tend to feel more energetic when they act more outgoing.', suggest: true })
  assert.ok(p.includes('- A\n- B'))
  assert.ok(p.includes('<note>Lunch with the team.</note>'))
  assert.ok(p.includes('"Go, go, go"'))
  assert.deepEqual((WRITER_SCHEMA as { required: string[] }).required, ['headline', 'body', 'notice', 'suggestion'])
})

test('checks: fields, length, dashes, exclamation marks, banned words', () => {
  assert.equal(checkInsight(JSON.stringify(ok)).ok, true)
  assert.equal(checkInsight('nope').ok, false)
  assert.equal(checkInsight(JSON.stringify({ ...ok, notice: '' })).ok, false)
  assert.equal(checkInsight(JSON.stringify({ ...ok, headline: 'x '.repeat(20) })).ok, false)
  assert.equal(checkInsight(JSON.stringify({ ...ok, body: 'Busy days — with people.' })).ok, false)
  assert.equal(checkInsight(JSON.stringify({ ...ok, body: 'Great week!' })).ok, false)
  assert.equal(checkInsight(JSON.stringify({ ...ok, suggestion: 'You should plan more.' })).ok, false)
  assert.equal(checkInsight(JSON.stringify({ ...ok, suggestion: '' }), false).ok, true) // no suggestions for this trait
  assert.equal(checkInsight(JSON.stringify(ok), false).ok, false)
})
