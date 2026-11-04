import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SUGGEST_MAX, SUGGEST_TEXT_MAX, cleanSuggestText, parseSuggestions, suggestCandidates, suggestPrompt, suggestSchema } from './traitSuggest'

const C = suggestCandidates()

test('candidates: the described traits only, each with its question and both ends', () => {
  assert.equal(C.length, 29)
  assert.ok(!C.some((c) => c.facetId === 'Liberalism'))
  const g = C.find((c) => c.facetId === 'Gregariousness')!
  assert.equal(g.question, 'How did being around others feel today?')
  assert.ok(g.low && g.high)
})

test('the text is tidied and capped; empty is nothing', () => {
  assert.equal(cleanSuggestText('  I want to track\n how I am   socialising  '), 'I want to track how I am socialising')
  assert.equal(cleanSuggestText('x'.repeat(500))!.length, SUGGEST_TEXT_MAX)
  assert.equal(cleanSuggestText('   '), null)
})

test('the prompt lists every candidate and fences the text; the schema allows only their ids', () => {
  const p = suggestPrompt('how I socialise', C)
  for (const c of C) assert.ok(p.includes(`- ${c.facetId}:`))
  assert.ok(p.endsWith('<text>how I socialise</text>'))
  const items = (suggestSchema(C) as { properties: { suggestions: { items: { properties: { facetId: { enum: string[] } } } } } }).properties.suggestions.items
  assert.deepEqual(items.properties.facetId.enum, C.map((c) => c.facetId))
})

test('parse: only listed ids, no repeats, active traits left out, at most 3, bad reasons dropped', () => {
  const raw = JSON.stringify({ suggestions: [
    { facetId: 'Gregariousness', reason: 'You asked about time with people.' },
    { facetId: 'Made-up', reason: 'x' },
    { facetId: 'Gregariousness', reason: 'again' },
    { facetId: 'Activity Level', reason: 'Already in your practice.' },
    { facetId: 'Friendliness', reason: 'How you warm to new people — a dash.' },
    { facetId: 'Liberalism', reason: 'Never suggested.' },
    { facetId: 'Cheerfulness', reason: 'y'.repeat(200) },
    { facetId: 'Trust', reason: 'One too many.' },
  ] })
  const out = parseSuggestions(raw, C, ['Activity Level'])
  assert.deepEqual(out.map((s) => s.facetId), ['Gregariousness', 'Friendliness', 'Cheerfulness'])
  assert.equal(out.length, SUGGEST_MAX)
  assert.equal(out[0].reason, 'You asked about time with people.')
  assert.equal(out[1].reason, '')
  assert.equal(out[2].reason, '')
  assert.deepEqual(parseSuggestions('not json', C), [])
  assert.deepEqual(parseSuggestions('{"suggestions": "no"}', C), [])
})
