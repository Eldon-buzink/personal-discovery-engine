import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { CheckDay, Finding, Tag } from './findings'
import type { Position } from './reviewRules'
import { answerLine, backedUpLine, endDaysLine, endsToTell, everyWeekLine, monthMeaningLine, otherSideTop, reasonsLine, daysWithoutWhy, summaryLines, takeawayLine, traitCards, weekMeaningLine, whereLine, whyPrompt } from './reviewInsight'

const P = (...ps: Position[]) => ps.map((position) => ({ position }))
// Monday 2026-10-26 on.
const D = (ps: Position[], tags: Tag[][] = [], notes: (string | null)[] = []): CheckDay[] => ps.map((position, i) => ({ date: new Date(Date.UTC(2026, 9, 26 + i)).toISOString().slice(0, 10), position, tags: tags[i] ?? [], note: notes[i] ?? null }))
const WEEK = D(
  ['mid', 'high', 'mid', 'mid', 'mid', 'high', 'low'],
  [['work'], ['people', 'work'], ['work'], ['alone', 'work'], ['work'], ['people', 'rest'], ['alone', 'rest']],
  [null, 'Lunch with the team got me going.', null, null, null, 'Long walk with Sam in the afternoon.', 'Stayed home and slept in.'],
)

test('the answer line is the sentence after the word', () => {
  assert.equal(answerLine('Activity Level', 'high'), 'Go, go, go')
  assert.equal(answerLine('Self-Discipline', 'mid'), 'I kept a decent pace')
})

test('where you were', () => {
  assert.equal(whereLine('Activity Level', WEEK, 'high'), 'Your report puts you at “Go, go, go”. This week you were mostly at “Steadily on the move”: 4 of 7 days.')
  assert.equal(whereLine('Self-Discipline', P('mid', 'mid', 'mid', 'mid', 'mid', 'low', 'high'), 'mid'), 'Right where your report puts you: “I kept a decent pace” on 5 of 7 days.')
  assert.equal(whereLine('Activity Level', P('mid', 'mid', 'high', 'high', 'low'), 'high'), 'This week moved around: “Steadily on the move” on 2 days, “Go, go, go” on 2, “Slow and deliberate” on 1.')
  assert.equal(whereLine('Activity Level', P('mid', 'mid', 'mid', 'high', 'high'), 'high', 'month'), 'Your report puts you at “Go, go, go”. This month you were most often at “Steadily on the move”: 3 of 5 days.')
  assert.equal(whereLine('Activity Level', [], 'high'), null)
})

test('every week', () => {
  const w = [P('mid', 'mid', 'high'), P('mid', 'mid', 'low'), P('mid', 'high', 'mid'), P('mid', 'mid', 'mid')]
  assert.equal(everyWeekLine(w, 'high'), 'It came up most in every week.')
  assert.equal(everyWeekLine(w, 'mid'), null)
  assert.equal(everyWeekLine([P('mid', 'mid', 'mid'), P('high', 'high', 'high'), P('mid', 'mid', 'mid')], 'low'), null)
})

test('the days at the ends, with tags and notes', () => {
  assert.deepEqual(endsToTell(WEEK), ['high', 'low'])
  assert.equal(endDaysLine('Activity Level', WEEK, 'high'), 'Both your days at “Go, go, go” were with people: Tuesday (“Lunch with the team got me going”) and Saturday (“Long walk with Sam in the afternoon”).')
  assert.equal(endDaysLine('Activity Level', WEEK, 'low'), 'Your one day at “Slow and deliberate” was on your own: Sunday (“Stayed home and slept in”).')
  assert.equal(endDaysLine('Activity Level', D(['high', 'high', 'high'], [['work'], ['rest'], []]), 'high'), 'Your days at “Go, go, go”: Monday, Tuesday and Wednesday.')
  assert.equal(endDaysLine('Activity Level', WEEK, 'mid'), 'Your days at “Steadily on the move”: Monday, Wednesday, Thursday and Friday.') // work is on most days, so it isn't news
})

test('what brings an answer out: a week (hedged) and a month (from a finding)', () => {
  assert.equal(weekMeaningLine('Activity Level', WEEK), 'This week, time with people seemed to bring out “Go, go, go”.')
  assert.equal(weekMeaningLine('Activity Level', D(['high', 'low'], [['people'], ['alone']])), null)
  const f = { kind: 'tag-vs-rest', a: 'people', b: 'others', answer: 'high', aCount: 7, aTotal: 8, bCount: 1, bTotal: 20 } as Finding
  assert.equal(monthMeaningLine('Activity Level', f), 'Time with people brings out “Go, go, go” in you: 7 of your 8 days with people, against 1 of your 20 other days.')
})

test('backed up by your own words', () => {
  const f = { a: 'people', b: 'others' } as Finding
  const noticed = [{ week: 'Oct 12 – Oct 18', text: 'Working from home all day wears me out.' }, { week: 'Oct 19 – Oct 25', text: 'I have more energy on days I see people.' }]
  assert.equal(backedUpLine(f, noticed), 'In the week of Oct 19 you wrote “I have more energy on days I see people”. Your check-ins back that up.')
  assert.equal(backedUpLine({ a: 'rest', b: 'work' } as Finding, noticed), null)
})

test('the summary across traits', () => {
  const steady = D(['mid', 'mid', 'high', 'mid', 'low', 'mid', 'mid'])
  const ts = [
    { facet: 'Activity Level', name: 'Energized', report: 'high' as Position, days: WEEK },
    { facet: 'Self-Discipline', name: 'Steady', report: 'mid' as Position, days: steady },
    { facet: 'Orderliness', name: 'Organized', report: 'mid' as Position, days: D(['mid', 'mid']) },
  ]
  const s = summaryLines(ts, 'week', 7)
  assert.equal(s.lead, 'Energized moved away from your report this week. Steady stayed where it puts you.')
  assert.deepEqual(s.lines, [
    'You checked in on 7 of 7 days.',
    'Energized: mostly \u201cSteadily on the move\u201d, where your report says \u201cGo, go, go\u201d.',
    'Energized: time with people seemed to bring out \u201cGo, go, go\u201d.',
    'Organized has 2 check-ins this week. A review needs 3.',
  ])
  assert.equal(s.most, 'Activity Level')
  assert.equal(summaryLines([ts[1]], 'week', 7).lead, 'A week that fits your report: Steady sat where your report puts you.')
  assert.equal(summaryLines([ts[2]], 'week', 7).lead, 'Not enough check-ins yet this week for a review.')
})

test('what to take from it: tied back to the report word', () => {
  assert.equal(otherSideTop(WEEK, 'people', 'alone'), null) // alone: one mid, one low, no single most common
  assert.equal(otherSideTop(WEEK, 'people', 'others'), 'mid')
  assert.equal(takeawayLine('Activity Level', 'Energized', 'high', 'people', 'others', 'high', 'mid', 'month'),
    'When you\'re with people, you\'re the Energized your report describes. On your other days, you\'re more \u201cSteadily on the move\u201d.')
  assert.equal(takeawayLine('Activity Level', 'Energized', 'high', 'people', 'alone', 'high', null, 'week'),
    'This week, when you were with people, you were the Energized your report describes.')
  assert.equal(takeawayLine('Anxiety', 'Alert', 'mid', 'work', 'rest', 'high', 'mid', 'month'),
    'On work days, you\'re more \u201cI kept an eye out for what could go wrong most of the day\u201d, which isn\'t where your report puts you. On rest days, you\'re more \u201cI noticed it, but stayed steady\u201d.')
})

test('reasons: a nudge when fewer than half have one, and the end days to ask about', () => {
  assert.equal(reasonsLine(WEEK), 'You added a reason on 3 of 7 check-ins. Reasons are what let your review say why.')
  assert.equal(reasonsLine(WEEK.map((d) => ({ ...d, note: 'x' }))), null)
  const plain = D(['mid', 'high', 'mid', 'low'])
  assert.deepEqual(daysWithoutWhy(plain).map((d) => d.date), ['2026-10-27', '2026-10-29'])
  assert.equal(whyPrompt('Activity Level', plain[1]), 'What made Tuesday \u201cGo, go, go\u201d?')
})

test('summary cards, one per trait', () => {
  const cards = traitCards([
    { facet: 'Activity Level', name: 'Energized', report: 'high', days: WEEK },
    { facet: 'Orderliness', name: 'Organized', report: 'mid', days: D(['mid', 'mid']) },
  ], 'week')
  assert.equal(cards[0].text, 'Mostly \u201cSteadily on the move\u201d, where your report says \u201cGo, go, go\u201d. Time with people seemed to bring out \u201cGo, go, go\u201d.')
  assert.deepEqual(cards[1], { facet: 'Orderliness', name: 'Organized', ready: false, text: '2 check-ins this week. A review needs 3.' })
})

test('the summary only claims what is true when a trait moved around', () => {
  const split = D(['low', 'high', 'low', 'high'])
  const moved = { facet: 'Activity Level', name: 'Energized', report: 'high' as Position, days: D(['mid', 'mid', 'mid', 'high']) }
  const around = { facet: 'Self-Discipline', name: 'Steady', report: 'mid' as Position, days: split }
  assert.equal(summaryLines([moved, around], 'week', 7).lead, 'Energized moved away from your report this week. The other trait moved around.')
  assert.equal(summaryLines([around], 'week', 7).lead, 'No trait had one clear answer this week. Each one moved around.')
})
