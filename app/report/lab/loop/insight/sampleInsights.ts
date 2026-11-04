// Report lab: hand-written stand-ins for what the model writes
// (app/actions/writeReviewInsight.ts), from the facts the code found for the
// demo person and their notes. The lab has no AI key, so these show the
// shape and the voice. Each follows the writer's rules (lib/known/reviewWriter.ts),
// which the lab checks with checkInsight. [LAB COPY]. Lab only.

import type { Insight } from '@/lib/known/reviewWriter'

export const SAMPLE: Record<string, Insight> = {
  'week:summary': {
    headline: 'A week lifted by people and worn down by Friday.',
    body: 'Your busiest, most focused days were the ones with someone in them. Friday was the low point again, the third time in four weeks. All week your pace ran steadier than the Energized in your report.',
    notice: 'Notice how your week feels from Wednesday on.',
    suggestion: 'You could plan something with a friend for Thursday.',
  },
  'week:Activity Level': {
    headline: 'People are where your energy comes from.',
    body: 'Both of your “Go, go, go” days had someone in them: lunch with the team and a walk with Sam. On those same days you also pushed through your list. For a month now your usual pace has been steadier than your report, which may describe your days with people best.',
    notice: 'Notice what your energy does on a day with no one in it.',
    suggestion: 'You could put one plan with someone in the middle of your week.',
  },
  'week:Self-Discipline': {
    headline: 'Your steady pace holds until Friday.',
    body: 'Most days you kept the decent pace your report describes. Friday is the exception, three of the last four, and your note says why: “Skipped the run, too tired.” The days you pushed hardest were your busiest days, spent with people.',
    notice: 'Notice how tired you are by Thursday evening.',
    suggestion: 'You could move one hard task from Friday to Tuesday.',
  },
  'month:summary': {
    headline: 'People lift you, and work keeps you watchful.',
    body: 'With people, your energy and your focus rose together. Work days kept you on watch, while rest days let you settle. Fridays stayed your hardest day all month.',
    notice: 'Notice which days end with you feeling like yourself.',
    suggestion: 'You could protect one evening a week for someone you like.',
  },
  'month:Activity Level': {
    headline: 'You are the Energized of your report mostly with people around.',
    body: 'With people you were at “Go, go, go” on 7 of 8 days. Without them, once in 20. You wrote the same thing yourself on Oct 19. Your report may lean on days like these: people tend to remember their most vivid moments best.',
    notice: 'Notice how long the lift lasts after time with people.',
    suggestion: 'You could start the week with something social on Monday.',
  },
  'month:Self-Discipline': {
    headline: 'Your focus and your energy rise and fall together.',
    body: 'On 6 of the 7 days you pushed through, you were also at “Go, go, go”. Fridays go the other way: three of the last four you drifted, and two of your notes say you were tired by then. Your discipline seems to run on energy, not willpower alone.',
    notice: 'Notice what Thursday takes out of you.',
    suggestion: 'You could keep Fridays for lighter tasks.',
  },
  'month:Anxiety': {
    headline: 'Work keeps you on watch, and rest lets you settle.',
    body: 'On all 8 rest days you noticed worries but stayed steady, the Alert your report describes. On work days you kept an eye out for what could go wrong. It has been that way every week this month.',
    notice: 'Notice when on a work day the watching starts.',
    suggestion: '',
  },
}
