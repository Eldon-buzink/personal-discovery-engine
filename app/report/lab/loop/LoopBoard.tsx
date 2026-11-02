'use client'

// Report lab: the review loop options board. Every screen is a real page
// (/report/lab/loop/view) in an iframe at 390 and at 1280 (shown at half
// size), so the layouts are the true ones. Each iframe reports its height.
// Frames: the same screen paused at 0 ms, mid-way and at rest. Lab only.

import { useEffect, useState, type ReactNode } from 'react'
import { type, color } from '@/lib/design/type'
import type { ViewId } from './scenario'

const ink = color.ink, soft = color.body

function useHeights() {
  const [h, setH] = useState<Record<string, number>>({})
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || typeof e.data?.loopFrame !== 'string') return
      setH((prev) => (prev[e.data.loopFrame] === e.data.height ? prev : { ...prev, [e.data.loopFrame]: e.data.height }))
    }
    window.addEventListener('message', on)
    return () => window.removeEventListener('message', on)
  }, [])
  return h
}

function Phone({ s, id, heights, t, clip }: { s: ViewId; id: string; heights: Record<string, number>; t?: number; clip?: number }) {
  const h = clip ?? heights[id] ?? 900
  return (
    <div style={{ width: 390, flexShrink: 0 }}>
      <p style={{ ...type.meta, margin: '0 0 6px' }}>{t === undefined ? '390' : t >= 5000 ? 'At rest' : `${t} ms`}</p>
      <iframe title={`${s} at 390`} src={`/report/lab/loop/view?s=${s}&id=${id}${t !== undefined ? `&t=${t}` : ''}`} loading="lazy"
        style={{ width: 390, height: h, border: '1px solid #DAD3C3', borderRadius: 16, background: color.bg, display: 'block' }} />
    </div>
  )
}

function Desktop({ s, id, heights }: { s: ViewId; id: string; heights: Record<string, number> }) {
  const h = heights[id] ?? 800
  return (
    <div style={{ width: 640, flexShrink: 0 }}>
      <p style={{ ...type.meta, margin: '0 0 6px' }}>1280, shown at half size</p>
      <div style={{ width: 640, height: h / 2, overflow: 'hidden', border: '1px solid #DAD3C3', borderRadius: 12 }}>
        <iframe title={`${s} at 1280`} src={`/report/lab/loop/view?s=${s}&id=${id}`} loading="lazy"
          style={{ width: 1280, height: h, border: 0, transform: 'scale(0.5)', transformOrigin: '0 0', background: color.bg, display: 'block' }} />
      </div>
    </div>
  )
}

function Case({ s, title, note, heights }: { s: ViewId; title: string; note: ReactNode; heights: Record<string, number> }) {
  return (
    <section id={s} style={{ marginTop: 48 }}>
      <h3 style={{ ...type.display4, color: ink, margin: 0 }}>{title}</h3>
      <p style={{ ...type.body, color: soft, margin: '4px 0 14px', maxWidth: 820 }}>{note}</p>
      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <Phone s={s} id={`${s}-390`} heights={heights} />
        <Desktop s={s} id={`${s}-1280`} heights={heights} />
      </div>
    </section>
  )
}

function Frames({ s, title, note, clip, mid }: { s: ViewId; title: string; note: string; clip: number; mid: number }) {
  return (
    <section style={{ marginTop: 40 }}>
      <h3 style={{ ...type.display4, color: ink, margin: 0 }}>{title}</h3>
      <p style={{ ...type.body, color: soft, margin: '4px 0 14px', maxWidth: 820 }}>{note}</p>
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        {[0, mid, 5000].map((t) => <Phone key={t} s={s} id={`${s}-f${t}`} heights={{}} t={t} clip={clip} />)}
      </div>
    </section>
  )
}

const H2 = ({ children }: { children: ReactNode }) => <h2 style={{ ...type.display3, color: ink, margin: '64px 0 0' }}>{children}</h2>

export default function LoopBoard() {
  const heights = useHeights()
  return (
    <main style={{ minHeight: '100vh', background: '#EFEBE2', padding: '28px 16px 80px' }}>
      <div style={{ maxWidth: 1260, margin: '0 auto' }}>
        <h1 style={{ ...type.display2, color: ink, margin: 0 }}>The review loop: week, month, quarter</h1>
        <p style={{ ...type.body, color: soft, margin: '8px 0 0', maxWidth: 820 }}>
          The demo person: 13 weeks from Aug 3. Activity Level with People and Time alone tags, Self-Discipline with Work and Rest, Orderliness with 2 days last week,
          Anxiety for the excluded case. Every sentence comes from lib/known/reviewLoop.ts and the finding engine with the tuned rule. Each screen is the real page at
          390 and at 1280. All copy is [LAB COPY].
        </p>
        <div style={{ marginTop: 20, padding: '16px 20px', borderRadius: 16, background: color.bg, border: '1px solid #DAD3C3', maxWidth: 820 }}>
          <p style={{ ...type.ui, color: ink, margin: 0 }}>Recommendation</p>
          <p style={{ ...type.body, color: soft, margin: '4px 0 0' }}>
            Option A for the week. It reads low to high like the check-in, every answer gets one blob, and it uses the same piece the month and the quarter use, so the three reviews share one picture.
            Option B makes the most common answer louder, which is a verdict in shape: the eye reads the big blob as &ldquo;you&rdquo;. B also needs placed positions that break with a fourth answer or a narrow screen.
          </p>
        </div>

        <H2>Week: noticing</H2>
        <Case s="week-a" title="Week, option A: one blob per answer" heights={heights}
          note="Activity Level is the hero (one step from the report, the widest range). Sized by days (area), low to high, the report's answer says so. Notes from both ends with tags, the coincidence line, the question. More (1) holds Self-Discipline; Orderliness has 2 days, so only the system line." />
        <Case s="week-b" title="Week, option B: one big blob with satellites" heights={heights}
          note="The most common answer as the big blob, lower answers to its left, higher to its right. Everything else is the same as A." />
        <Case s="week-untagged" title="Week without tags" heights={heights}
          note="No chips, no coincidence line. The quiet capture line shows because fewer than half the days have a tag." />
        <Case s="week-more" title="Week, More open" heights={heights}
          note="Self-Discipline with the smaller option A visual and its two sentences. No notes or question for the extra traits: one question per week." />

        <H2>Month: learning and trying</H2>
        <Case s="month-finding" title="Month with a finding" heights={heights}
          note="Two blobs with the same answer word, sized by its share in each group, the count under each. See every day, Your read (R1), how it moved, the sustained line (it differs from the report), what you noticed, the quiet try link (drafts shown), and Done with this for now." />
        <Case s="month-nofinding" title="Month without a finding" heights={heights}
          note="Self-Discipline: the report-fit picture (option A for the month) and sentence, the quiet missing line, how it moved. No sustained line (it matches the report). The try link offers only Write your own: no any/any option is in the library for this trait." />
        <Case s="month-experiment" title="Month with an experiment result" heights={heights}
          note="Numbers only, in the same two-blob picture as a finding. Keep going, Change it, Stop. Done with this for now shows after a finished experiment." />
        <Case s="month-excluded" title="Month for an excluded trait (Anxiety)" heights={heights}
          note="The finding and Your read, no try link at all. Done with this for now stays (there is a finding)." />

        <H2>Quarter: deciding</H2>
        <Case s="quarter" title="Quarter" heights={heights}
          note="Report and quarter blobs: apart when the words differ (Activity), overlapping when they match (Self-Discipline). First 4 weeks against the last 4, the experiment, what you noticed, and the only Still the right traits? decision." />

        <H2>Motion, 3 frames each</H2>
        <p style={{ ...type.body, color: soft, margin: '8px 0 0', maxWidth: 820 }}>
          Each frame is the real page paused at that moment. Entrances only, ease-out, nothing loops. Reduced motion shows the last frame at once.
        </p>
        <Frames s="week-a" title="Week A: the answers fill in" note="Fill 400 ms, 40 ms apart, low to high." clip={430} mid={160} />
        <Frames s="week-b" title="Week B: the big blob fills, the satellites fade in" note="The same timing; satellites fade after the big blob." clip={470} mid={160} />
        <Frames s="month-finding" title="Month: the two context blobs fill" note="Fill 400 ms, the second 40 ms after the first." clip={430} mid={160} />
        <Frames s="quarter" title="Quarter: the one moving blob" note="Only the first trait's quarter blob moves, 40 px over 600 ms, ease-out. Everything else is still." clip={430} mid={200} />

        <H2>The old board beside the new one</H2>
        <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap', marginTop: 16 }}>
          <div style={{ width: 640 }}>
            <p style={{ ...type.meta, margin: '0 0 6px' }}>Old: /report/lab/findings at 1280, half size</p>
            <div style={{ width: 640, height: 1400, overflow: 'hidden', border: '1px solid #DAD3C3', borderRadius: 12 }}>
              <iframe title="The old board" src="/report/lab/findings" loading="lazy" style={{ width: 1280, height: 2800, border: 0, transform: 'scale(0.5)', transformOrigin: '0 0', display: 'block' }} />
            </div>
          </div>
          <Phone s="week-a" id="compare-390" heights={heights} />
        </div>
      </div>
    </main>
  )
}
