// Report lab: a trait of your own (draft rules for the options board). The
// user's own name, question and three answers; no baseline, no direction,
// no library experiments; shares the cap of 4 with assessment traits; its
// text never goes to a model. Lab only: the real version gets its tests
// first, after the owner picks.

import type { CheckDay } from '@/lib/known/findings'
import type { Position } from '@/lib/known/reviewRules'
import type { HSL } from '@/lib/known/blobColour'
import { ACTIVE_FACET_CAP } from '@/lib/known/practiceConfig'
import { DAYS, MONTH, dateOf } from '../scenario'

/** The screens of the own-trait board (/report/lab/loop/own/view?s=). */
export const OWN_VIEWS = ['manage', 'manage-add', 'manage-full', 'manage-own', 'finding-entry', 'create', 'create-starter', 'create-errors', 'checkin', 'review-week', 'review-month'] as const
export type OwnViewId = (typeof OWN_VIEWS)[number]

export const LIMITS = { name: 20, question: 80, word: 16, sentence: 40 } as const

/** A neutral warm grey, outside the five cluster hues: it reads as yours, not from the report. */
export const OWN_COLOUR: HSL = [40, 14, 72]

export interface OwnAnswer { word: string; sentence: string }
export interface OwnTraitDraft { name: string; question: string; answers: [OwnAnswer, OwnAnswer, OwnAnswer] }

/** [LAB COPY] Three starters (from autonomy, competence and relatedness), in plain words. */
export const STARTERS: { id: 'autonomy' | 'competence' | 'relatedness'; draft: OwnTraitDraft }[] = [
  { id: 'autonomy', draft: { name: 'My own way', question: 'How much did today feel like your own choice?', answers: [{ word: 'Pushed', sentence: 'Mostly doing what others wanted.' }, { word: 'Mixed', sentence: 'Some of each.' }, { word: 'My own', sentence: 'I chose most of what I did.' }] } },
  { id: 'competence', draft: { name: 'Capable', question: 'How capable did you feel today?', answers: [{ word: 'Stuck', sentence: 'Things felt hard to get right.' }, { word: 'Finding it', sentence: 'Some things went well.' }, { word: 'Capable', sentence: 'I handled what came up.' }] } },
  { id: 'relatedness', draft: { name: 'Connected', question: 'How connected did you feel to people today?', answers: [{ word: 'Apart', sentence: 'I felt on my own.' }, { word: 'In touch', sentence: 'A little contact.' }, { word: 'Close', sentence: 'I felt close to someone.' }] } },
]

export const BLANK: OwnTraitDraft = { name: '', question: '', answers: [{ word: '', sentence: '' }, { word: '', sentence: '' }, { word: '', sentence: '' }] }

/** Plain messages, one per problem, in the order of the form. */
export function problems(d: OwnTraitDraft): string[] {
  const out: string[] = []
  const len = (s: string) => s.trim().length
  if (!len(d.name)) out.push('Give it a name.')
  else if (len(d.name) > LIMITS.name) out.push(`Keep the name to ${LIMITS.name} letters.`)
  if (!len(d.question)) out.push('Write the question you will answer each day.')
  else if (len(d.question) > LIMITS.question) out.push(`Keep the question to ${LIMITS.question} letters.`)
  d.answers.forEach((a, i) => {
    if (!len(a.word)) out.push(`Answer ${i + 1} needs a word.`)
    else if (len(a.word) > LIMITS.word) out.push(`Keep answer ${i + 1} to ${LIMITS.word} letters.`)
    if (len(a.sentence) > LIMITS.sentence) out.push(`Keep the line under answer ${i + 1} to ${LIMITS.sentence} letters.`)
  })
  const words = d.answers.map((a) => a.word.trim().toLowerCase()).filter(Boolean)
  if (new Set(words).size < words.length) out.push('Use three different words.')
  return out
}

/** The shared cap: assessment traits and your own count together. */
export const canAdd = (active: number) => active < ACTIVE_FACET_CAP

const POS: Position[] = ['low', 'mid', 'high']
export const wordOf = (d: OwnTraitDraft, p: Position) => d.answers[POS.indexOf(p)].word

/** The demo's own trait (Connected) over the last 4 weeks, the same tags as the demo person. */
const TAGS: CheckDay['tags'][] = [['work'], ['people', 'work'], ['work'], ['alone', 'work'], ['work'], ['people', 'rest'], ['alone', 'rest']]
export const OWN_DAYS: CheckDay[] = Array.from({ length: DAYS - MONTH }, (_, k) => {
  const i = MONTH + k, wd = i % 7
  const position: Position = wd === 1 || wd === 5 ? (k === 8 ? 'mid' : 'high') : wd === 3 || wd === 6 ? (k === 13 ? 'mid' : 'low') : k % 3 === 0 ? 'high' : 'mid'
  return { date: dateOf(i), position, tags: TAGS[wd], note: k === 26 ? 'Dinner with my sister.' : null }
})
