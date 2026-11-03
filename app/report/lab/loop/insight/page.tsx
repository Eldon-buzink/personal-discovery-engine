'use client'

// Report lab: the review as insight board (owner feedback 2026-11-03, second round). Lab only.

import type { ReactNode } from 'react'
import { type, color } from '@/lib/design/type'
import { BoardH2, BoardH3, BoardNote, Desktop, Phone, useFrameHeights } from '../labFrame'
import type { InsightViewId } from './InsightViews'

const src = (s: InsightViewId) => `/report/lab/loop/insight/view?s=${s}`

function Row({ items, heights }: { items: { s: InsightViewId; label: string }[]; heights: Record<string, number> }) {
  return (
    <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap', marginTop: 12 }}>
      {items.map((x) => <Phone key={x.s} src={src(x.s)} id={`${x.s}-390`} heights={heights} label={x.label} />)}
    </div>
  )
}
const Step = ({ title, note, children }: { title: string; note: ReactNode; children: ReactNode }) => (
  <section style={{ marginTop: 40 }}><BoardH3>{title}</BoardH3><BoardNote>{note}</BoardNote>{children}</section>
)

export default function InsightBoard() {
  const heights = useFrameHeights()
  return (
    <main style={{ minHeight: '100vh', background: '#EFEBE2', padding: '28px 16px 80px' }}>
      <div style={{ maxWidth: 1260, margin: '0 auto' }}>
        <h1 style={{ ...type.display2, color: color.ink, margin: 0 }}>The review as insight</h1>
        <BoardNote>
          One trait at a time, in your own answer lines (the ones you tap in the check-in). Where you were next to your report, what went with it (days, tags, your notes), what tends to bring it out,
          and in a month something to try and a clear keep or pause. Interpretation, no advice. Every screen links to the next: start at Your practice and tap through. All copy is [LAB COPY].
        </BoardNote>

        <BoardH2>The way in</BoardH2>
        <Step title="Your practice, then the cluster" note="Your practice says what is ready before you open anything, and why a trait isn't. The review opens like the report: every trait you track as a blob, and under it your week in short, across all of them. Tap a blob and it moves to the centre with its own results underneath; Back to your week returns to the summary. A trait without enough check-ins stays in the cluster, faint, and says why.">
          <Row heights={heights} items={[{ s: 'practice', label: 'Your practice' }, { s: 'week', label: 'Your week' }, { s: 'month', label: 'Your month' }]} />
        </Step>

        <BoardH2>Week</BoardH2>
        <Step title="One trait's week (selected in the cluster)" note="The answers exactly as in the check-in, with the days for each; the most common one marked like a chosen answer, the report's labelled. Then the days at both ends with your notes, and a hedged reading of what went with it.">
          <Row heights={heights} items={[{ s: 'week-energized', label: 'Energized: a shift' }, { s: 'week-steady', label: 'Steady: like the report' }]} />
          <div style={{ marginTop: 24 }}><Desktop src={src('week-energized')} id="we-1280" heights={heights} /></div>
        </Step>

        <BoardH2>Month</BoardH2>
        <Step title="One trait's month (selected in the cluster)" note="Where you were, every week. What brings it out, with the numbers, and your own words when they say the same. Try something for a week: pick one, Add to my check-in puts a daily yes or no on this trait; Remove takes it off. Keep or pause, with how to bring it back.">
          <Row heights={heights} items={[{ s: 'month-energized', label: 'Energized: a pattern' }, { s: 'month-steady', label: 'Steady: no pattern' }, { s: 'month-alert', label: 'Alert: excluded from Try' }]} />
          <div style={{ marginTop: 24 }}><Desktop src={src('month-energized')} id="me-1280" heights={heights} /></div>
        </Step>
        <Step title="The check-in with an experiment" note="One extra tap under the answers, until the week ends. Stop this experiment is right there.">
          <Row heights={heights} items={[{ s: 'checkin-exp', label: 'Check-in' }]} />
        </Step>
      </div>
    </main>
  )
}
