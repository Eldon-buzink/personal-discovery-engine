import { test } from 'node:test'
import assert from 'node:assert/strict'
import { listWords, practiceName, traitEndsLine, traitEndsName } from './practiceLabel'

test('lists read naturally', () => {
  assert.equal(listWords(['A']), 'A')
  assert.equal(listWords(['A', 'B']), 'A and B')
  assert.equal(listWords(['A', 'B', 'C']), 'A, B and C')
})

test('own word first, else the two ends, never the science name', () => {
  const words = new Map([['Anxiety', 'Watchful']])
  assert.equal(practiceName('Anxiety', words), 'Watchful')
  assert.equal(practiceName('Self-Discipline', words), 'Fluid or disciplined')
  assert.equal(practiceName('Liberalism', words), 'Traditional or progressive')
  assert.equal(traitEndsName('Trust'), 'Vigilant or trusting')
  assert.equal(traitEndsLine('Anxiety'), 'Between untroubled and watchful')
  assert.equal(traitEndsLine('not-a-facet'), '')
})
