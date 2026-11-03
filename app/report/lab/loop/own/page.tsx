'use client'

// Report lab: the "Track something else" board. Manage with the field, the
// suggestions, the cap, no match, and the rest of the report; plus how the
// suggestions are made. Lab only.

import type { ReactNode } from 'react'
import { type, color } from '@/lib/design/type'
import { BoardH2, BoardNote, Desktop, Phone, useFrameHeights } from '../labFrame'
import type { TrackViewId } from './trackData'

const src = (s: TrackViewId) => `/report/lab/loop/own/view?s=${s}`
const List = ({ items }: { items: ReactNode[] }) => <ul style={{ ...type.body, color: color.body, maxWidth: 820, margin: '8px 0 0', paddingLeft: 20 }}>{items.map((x, i) => <li key={i} style={{ marginTop: 4 }}>{x}</li>)}</ul>

export default function TrackBoard() {
  const heights = useFrameHeights()
  const row = (items: { s: TrackViewId; label: string }[]) => (
    <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap', marginTop: 12 }}>
      {items.map((x) => <Phone key={x.s} src={src(x.s)} id={`${x.s}-390`} heights={heights} label={x.label} />)}
    </div>
  )
  return (
    <main style={{ minHeight: '100vh', background: '#EFEBE2', padding: '28px 16px 80px' }}>
      <div style={{ maxWidth: 1260, margin: '0 auto' }}>
        <h1 style={{ ...type.display2, color: color.ink, margin: 0 }}>Track something else</h1>
        <BoardNote>
          Manage has three groups: the traits in your practice, a field where you say what you&apos;d like to track, and the rest of your report. The platform suggests up to 3 traits from
          your report that fit, each in its own colour with your report word. You pick; nothing to write. All copy is [LAB COPY].
        </BoardNote>

        <BoardH2>Manage</BoardH2>
        {row([{ s: 'manage', label: 'Before asking' }, { s: 'manage-suggested', label: "“I want to track how I'm socialising”" }, { s: 'manage-full', label: 'At 4 of 4' }])}
        {row([{ s: 'manage-nomatch', label: 'Nothing fits' }, { s: 'manage-more', label: 'More from your report, open' }])}
        <div style={{ marginTop: 24 }}><Desktop src={src('manage-suggested')} id="suggested-1280" heights={heights} label="With suggestions, 1280 at half size" /></div>

        <BoardH2>How the suggestions are made</BoardH2>
        <List items={[
          'app/actions/suggestTraits.ts sends the text and the list of 29 traits (name, daily question, both ends) to Claude Opus 5.5 at low effort, with a refusal fallback to Claude Opus 4.8.',
          'The answer is held to the list twice: the output schema only allows listed ids, and parseSuggestions drops anything else, repeats, traits already in your practice, and reasons that are too long or have a dash. At most 3.',
          'The model never writes a trait, a question or answers. A suggestion is an ordinary trait from your report, so the check-in, reviews, findings and experiments all work as they do now. No new tables.',
          'Signed in only, 20 an hour per person. The text is not stored and not logged (only an error status is). Values is never suggested.',
          'This changes the earlier rule that no model sees this text. The privacy page needs one line (draft in docs/review-loop-drafts.md).',
          'The lab has no signed-in person and no AI key, so the cards here come from a keyword stand-in with the same rules (trackData.ts).',
        ]} />
      </div>
    </main>
  )
}
