'use client'

// Report lab: the check-in board, stacked option A next to the current
// check-in, at 390 and 1280, and 3 frames of the choice. Lab only.

import { type, color } from '@/lib/design/type'
import { BoardH2, BoardH3, BoardNote, Desktop, Phone, frameLabel, useFrameHeights } from '../labFrame'

const src = (v: 'current' | 'stacked', pick?: string, t?: number) => `/report/lab/loop/checkin/view?v=${v}${pick ? `&pick=${pick}` : ''}${t !== undefined ? `&t=${t}` : ''}`

export default function CheckInBoard() {
  const heights = useFrameHeights()
  return (
    <main style={{ minHeight: '100vh', background: '#EFEBE2', padding: '28px 16px 80px' }}>
      <div style={{ maxWidth: 1260, margin: '0 auto' }}>
        <h1 style={{ ...type.display2, color: color.ink, margin: 0 }}>The check-in: stacked option A</h1>
        <BoardNote>
          The demo person&apos;s first check-in of the day (Activity Level, 1 of 3). Only the answer rows change: a soft blob in the trait&apos;s colour, the answer word in
          italic serif and its sentence. The chosen blob fills and settles (fill 400 ms, settle 450 ms, ease-out); the others stay faint. All copy is [LAB COPY].
        </BoardNote>

        <BoardH2>Before anything is chosen</BoardH2>
        <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap', marginTop: 16 }}>
          <Phone src={src('current')} id="cur-390" heights={heights} label="Current, 390" />
          <Phone src={src('stacked')} id="st-390" heights={heights} label="Stacked A, 390" />
        </div>
        <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap', marginTop: 24 }}>
          <Desktop src={src('current')} id="cur-1280" heights={heights} label="Current, 1280 at half size" />
          <Desktop src={src('stacked')} id="st-1280" heights={heights} label="Stacked A, 1280 at half size" />
        </div>

        <BoardH2>With Active chosen</BoardH2>
        <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap', marginTop: 16 }}>
          <Phone src={src('current', 'mid')} id="cur-mid-390" heights={heights} label="Current, 390" />
          <Phone src={src('stacked', 'mid', 5000)} id="st-mid-390" heights={heights} label="Stacked A, 390" />
        </div>

        <BoardH2>3 frames: the choice</BoardH2>
        <section style={{ marginTop: 16 }}>
          <BoardH3>Active is tapped</BoardH3>
          <BoardNote>The row border and background change in 200 ms; the blob fills from faint and settles from a little larger. Reduced motion shows the last frame at once.</BoardNote>
          <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
            {[0, 150, 5000].map((t) => <Phone key={t} src={src('stacked', 'mid', t)} id={`st-f${t}`} heights={{}} label={frameLabel(t)} clip={760} />)}
          </div>
        </section>
      </div>
    </main>
  )
}
