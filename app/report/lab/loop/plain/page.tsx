'use client'

// Report lab: the plain-words review board (owner feedback 2026-11-03). Lab only.

import type { ReactNode } from 'react'
import { type, color } from '@/lib/design/type'
import { BoardH2, BoardH3, BoardNote, Desktop, Phone, frameLabel, useFrameHeights } from '../labFrame'
import type { PlainViewId } from './PlainViews'

const src = (s: PlainViewId, t?: number) => `/report/lab/loop/plain/view?s=${s}${t !== undefined ? `&t=${t}` : ''}`

function Case({ s, title, note, heights }: { s: PlainViewId; title: string; note: ReactNode; heights: Record<string, number> }) {
  return (
    <section style={{ marginTop: 48 }}>
      <BoardH3>{title}</BoardH3>
      <BoardNote>{note}</BoardNote>
      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <Phone src={src(s)} id={`${s}-390`} heights={heights} />
        <Desktop src={src(s)} id={`${s}-1280`} heights={heights} />
      </div>
    </section>
  )
}

export default function PlainBoard() {
  const heights = useFrameHeights()
  return (
    <main style={{ minHeight: '100vh', background: '#EFEBE2', padding: '28px 16px 80px' }}>
      <div style={{ maxWidth: 1260, margin: '0 auto' }}>
        <h1 style={{ ...type.display2, color: color.ink, margin: 0 }}>The review in plain words</h1>
        <BoardNote>
          After your feedback: the review only shows the trait you know (its blob and your report word) and says what the period means. The answer words, tags and notes are behind
          &ldquo;What is this based on&rdquo;. A week now interprets (it can be wrong: one week is little to go on); a month only states a pattern that passed the finding engine. Same demo person. All copy is [LAB COPY].
        </BoardNote>
        <div style={{ marginTop: 20, padding: '16px 20px', borderRadius: 16, background: color.bg, border: '1px solid #DAD3C3', maxWidth: 820 }}>
          <p style={{ ...type.ui, color: color.ink, margin: 0 }}>Recommendation</p>
          <p style={{ ...type.body, color: color.body, margin: '4px 0 0' }}>
            Option 2, two blobs. It shows the one thing the sentence says (how strong the trait was, next to your report or between two kinds of days) with only the word you already know, so the picture and the headline agree.
            Option 1 is calmer but the blob repeats the report and carries no news.
          </p>
        </div>

        <BoardH2>Week</BoardH2>
        <Case s="week-1" title="Option 1: one blob" heights={heights} note="The trait as in your report, then the headline and one line about your tags. Behind the link: each day's answer, tags and note. The question stays. More (1) and the system line stay." />
        <Case s="week-2" title="Option 2: two blobs" heights={heights} note="Your report and this week, the same word; the colour's strength is the level. A paler blob is a slower week." />

        <BoardH2>Month</BoardH2>
        <Case s="month-1" title="Option 1: one blob, with a finding" heights={heights} note="The finding as the headline in plain words, then how the month sat next to your report. The counts, week by week and every day are behind the link." />
        <Case s="month-2" title="Option 2: two blobs, with a finding" heights={heights} note="The two groups of days from the finding, the same word; the stronger blob is the busier kind of day." />
        <Case s="month-none" title="Option 2, no finding (Self-Discipline)" heights={heights} note="Report and this month. The headline says it was much like your report; the quiet line says what a comparison needs." />
        <Case s="month-excluded" title="Option 2, an excluded trait (Anxiety)" heights={heights} note="The finding in plain words; no try link." />

        <BoardH2>Motion, 3 frames</BoardH2>
        <section style={{ marginTop: 16 }}>
          <BoardH3>Week option 2: both blobs fill to their strength</BoardH3>
          <BoardNote>Fill 400 ms, the second 40 ms later, ease-out. Reduced motion shows the last frame at once.</BoardNote>
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            {[0, 160, 5000].map((t) => <Phone key={t} src={src('week-2', t)} id={`w2-f${t}`} heights={{}} label={frameLabel(t)} clip={520} />)}
          </div>
        </section>
      </div>
    </main>
  )
}
