import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { Day, Position } from './reviewRules'
import {
  cooccurrenceLines, mixList, monthCountsSentence, mostNotable, reflectionQuestion, standoutSentence, sustainedSentence, underMinimumLine,
  visibleWords, weekByWeekLine, weekComparison, weekSummary, type TraitWeek,
} from './reviewText'

const WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const days = (ps: Position[], extra: Partial<Day>[] = []): Day[] => ps.map((position, i) => ({ date: `2026-10-${19 + i}`, weekday: WD[i], position, ...extra[i] }))
const tw = (facet: string, name: string, report: Position | null, ps: Position[], extra: Partial<Day>[] = []): TraitWeek => ({ facet, name, report, days: days(ps, extra) })
const P = (...ps: Position[]) => ps.map((position) => ({ position }))

test('comparison with the report: stayed, a step toward the middle, a step toward an end, the other end', () => {
  assert.equal(weekComparison(tw('Anxiety', 'Alert', 'mid', ['mid', 'mid', 'high', 'mid'])), 'Alert stayed as your report found.')
  assert.equal(weekComparison(tw('Activity Level', 'Energized', 'high', ['mid', 'mid', 'mid', 'high'])), 'Energized moved a step toward the middle, mostly Active.')
  assert.equal(weekComparison(tw('Self-Discipline', 'Steady', 'mid', ['high', 'high', 'high', 'mid'])), 'Steady moved a step toward Disciplined.')
  assert.equal(weekComparison(tw('Assertiveness', 'Take-charge', 'high', ['low', 'low', 'low'])), 'Take-charge was mostly Receptive, the other end from your report.')
  assert.equal(weekComparison(tw('Assertiveness', 'Poised', null, ['mid', 'mid', 'low'])), 'Poised was mostly Poised.')
})

test('a flat mix and a tie are stated as counts, never as a direction', () => {
  assert.equal(weekComparison(tw('Activity Level', 'Energized', 'high', ['low', 'mid', 'high', 'low', 'mid', 'high'])), 'Energized was an even mix: 2 Measured, 2 Active and 2 Energized.')
  assert.equal(weekComparison(tw('Anxiety', 'Alert', 'mid', ['mid', 'high', 'mid', 'high'])), 'Alert was an even mix: 2 Alert and 2 Watchful.')
  assert.equal(weekComparison(tw('Anxiety', 'Alert', 'mid', ['mid', 'high', 'mid', 'high', 'mid'])), 'Alert was a mix: 3 Alert and 2 Watchful.')
  assert.equal(mixList('Anxiety', P('high', 'low', 'high')), '2 Watchful and 1 Untroubled')
})

test('standout days: one, several, and across two positions; the question follows the count', () => {
  const one = tw('Assertiveness', 'Take-charge', 'high', ['mid', 'mid', 'high', 'mid'])
  assert.equal(standoutSentence(one), 'For Take-charge, Wednesday was Take-charge.')
  assert.equal(reflectionQuestion(one), 'What was different on that day?')
  const two = tw('Anxiety', 'Alert', 'mid', ['mid', 'high', 'mid', 'high', 'mid'])
  assert.equal(standoutSentence(two), 'For Alert, Tuesday and Thursday were Watchful.')
  assert.equal(reflectionQuestion(two), 'What was different on those days?')
  const split = tw('Anxiety', 'Alert', 'mid', ['mid', 'high', 'mid', 'low', 'mid'])
  assert.equal(standoutSentence(split), 'For Alert, Thursday was Untroubled and Tuesday was Watchful.')
  assert.equal(standoutSentence(tw('Anxiety', 'Alert', 'mid', ['mid', 'high'])), null) // a tie has no standout days
})

test('the reminder is about the system, and the most notable trait is the one with the most standout days', () => {
  assert.equal(underMinimumLine(['Aesthetic']), 'Aesthetic needs 3 check-in days in a week to show here.')
  assert.equal(underMinimumLine(['Aesthetic', 'Warm']), 'Aesthetic and Warm need 3 check-in days in a week to show here.')
  assert.equal(underMinimumLine([]), null)
  const a = tw('Anxiety', 'Alert', 'mid', ['mid', 'high', 'mid', 'high', 'mid'])
  const b = tw('Assertiveness', 'Take-charge', 'high', ['mid', 'mid', 'high', 'mid'], [{}, {}, { note: 'Ran it.' }])
  assert.equal(mostNotable([b, a])?.name, 'Alert')
})

test('the weekly summary: comparisons, reminder, the notable trait, the rest behind More, and the word budget', () => {
  const traits = [
    tw('Anxiety', 'Alert', 'mid', ['mid', 'high', 'mid', 'high', 'mid', 'mid'], [{}, { tags: ['work'], note: 'Deadline moved up a day.' }, {}, { tags: ['work'], note: 'Two meetings back to back.' }]),
    tw('Assertiveness', 'Take-charge', 'high', ['mid', 'mid', 'high', 'mid', 'mid'], [{}, {}, { note: 'Ran the workshop when the lead was out.' }]),
    tw('Activity Level', 'Energized', 'high', ['low', 'mid', 'high', 'low', 'mid', 'high']),
    tw('Self-Discipline', 'Steady', 'mid', ['high', 'high', 'mid', 'high', 'high']),
    tw('Artistic Interests', 'Aesthetic', 'high', ['high', 'mid']),
  ]
  const s = weekSummary(traits, (t) => t)
  assert.equal(s.comparisons.length, 4)
  assert.equal(s.reminder, 'Aesthetic needs 3 check-in days in a week to show here.')
  assert.equal(s.notable?.sentence, 'For Alert, Tuesday and Thursday were Watchful.')
  assert.equal(s.notable?.tagLine, 'Both of those days were tagged work.')
  assert.deepEqual(s.more.map((m) => m.trait.name), ['Take-charge', 'Steady'])
  assert.ok(visibleWords(s) <= 70, `visible words ${visibleWords(s)}`)
})

test('monthly sentences: counts with the report, week by week, co-occurrence and the sustained line', () => {
  assert.equal(monthCountsSentence('Anxiety', [...P(...Array(13).fill('mid')), ...P(...Array(9).fill('high'))], 'mid'), '13 of 22 check-ins were Alert, 9 were Watchful. Your report found Alert.')
  assert.equal(monthCountsSentence('Self-Discipline', P('high', 'high', 'mid', 'low'), null), '2 of 4 check-ins were Disciplined, 1 was Fluid and 1 was Steady.')
  assert.equal(weekByWeekLine('Anxiety', [P('mid', 'mid', 'high'), P('high', 'mid'), P('mid', 'high', 'mid', 'high'), P('high', 'high', 'mid')]), 'Week by week: Alert, too few check-ins, an even mix, Watchful.')
  assert.equal(weekByWeekLine('Anxiety', [P('mid'), P('high', 'mid'), P(), P('high')]), 'Week by week shows once a week has 3 check-in days.')
  const month = days(['high', 'high', 'high', 'high', 'mid', 'high', 'high'], [{ tags: ['work'] }, { tags: ['work'] }, { tags: ['work'] }, { tags: ['work'] }, {}, {}, {}])
  assert.deepEqual(cooccurrenceLines('Anxiety', month, (t) => t), ['Watchful tends to come with work: on 4 of 6 Watchful days you tagged work.'])
  assert.equal(sustainedSentence('Self-Discipline', [P('mid', 'mid', 'mid'), P('high', 'high', 'mid'), P('high', 'high', 'high'), P('high', 'mid', 'high')]), 'For the last 3 weeks, your most common answer was Disciplined.')
  assert.equal(sustainedSentence('Self-Discipline', [P('high', 'high', 'high'), P('mid', 'mid', 'mid')]), null)
})
