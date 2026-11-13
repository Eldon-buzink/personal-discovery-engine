'use client'

import type { CSSProperties, ReactNode } from 'react'
import { type } from '@/lib/design/type'

// Round 3 lab: three layouts for /onboarding (and, once one is picked, the
// quick check intro). Same copy in all three so only the layout differs.
// Nothing here is used by the real page yet.

const cream = '#F7F4ED'
const charcoal = '#262420'
const charcoalSoft = '#56534D'
const line = '#E5E1D5'
const accent = '#3D6B5C'

const enter = (delay: number): CSSProperties => ({
  animation: 'fadeIn var(--dur-enter) var(--ease) both',
  animationDelay: `${delay}ms`,
})

const COPY = {
  heading: "There's no wrong way to answer.",
  lead: "You're here because something isn't quite clicking. Not a crisis, just a feeling that you make choices without really knowing why.",
  body: "You'll read 120 short statements and say how well each one fits you. From your answers, you get a clear picture of how you work. No types, no scores, no label to live up to.",
  points: [
    { title: 'Built on real psychology', text: 'The model researchers have tested for decades. No made-up categories.' },
    { title: 'Your answers stay yours', text: 'Nothing is shared or sold.' },
    { title: 'Go at your own pace', text: "Stop any time. We keep your place for 30 days." },
  ],
  steps: [
    { title: 'Answer 120 short statements', text: 'Say how well each one fits you. Most people take 12 to 15 minutes.' },
    { title: 'See your first five traits', text: 'Free, as soon as you finish. Each one in your own words.' },
    { title: 'Unlock the rest if you want', text: 'All 30 traits and how they show up in your life. One payment.' },
  ],
  meta: 'Takes most people 12 to 15 minutes, in one go or several',
}

function Wordmark({ align = 'center' }: { align?: 'center' | 'left' }) {
  return <span style={{ ...enter(0), fontFamily: 'var(--font-display)', fontSize: 15, color: '#8C8A83', display: 'block', textAlign: align }}>Bearing</span>
}

function StartButton({ meta = COPY.meta }: { meta?: string }) {
  return (
    <div className="ob-cta">
      <div className="ob-cta-inner">
        <button type="button" style={{ ...type.ui, fontSize: 15, width: '100%', background: charcoal, color: cream, padding: '16px 24px', borderRadius: 9999, border: 'none', cursor: 'pointer' }}>
          Start
        </button>
        <p style={{ ...type.meta, margin: 0, textAlign: 'center' }}>{meta}</p>
      </div>
    </div>
  )
}

// On phones the button is pinned to the bottom (the page runs taller than
// the screen); from 640px it sits in the flow under the content.
const ctaCss = `
.ob-cta { position: fixed; left: 0; right: 0; bottom: 0; background: ${cream}; border-top: 1px solid ${line}; z-index: 10; }
.ob-cta-inner { max-width: 480px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; padding: 16px 24px calc(16px + env(safe-area-inset-bottom)); }
.ob-page { padding-bottom: 150px; }
@media (min-width: 640px) {
  .ob-cta { position: static; background: none; border: 0; }
  .ob-cta-inner { padding: 0; }
  .ob-page { padding-bottom: 64px; }
  .ob-cta { animation: fadeIn var(--dur-enter) var(--ease) 500ms both; }
}
`

function Page({ children, width = 480 }: { children: ReactNode; width?: number }) {
  return (
    <main className="ob-page" style={{ background: cream, minHeight: '100vh', paddingTop: 64, paddingLeft: 24, paddingRight: 24 }}>
      <style dangerouslySetInnerHTML={{ __html: ctaCss }} />
      <div style={{ maxWidth: width, margin: '0 auto' }}>{children}</div>
    </main>
  )
}

// A: centred, like the branch intros. Heading first, the mirror line as a
// quieter lead, then the three points as a small card with hairlines.
function OptionA() {
  return (
    <Page>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <Wordmark />
        <h1 style={{ ...type.display2, ...enter(100), color: charcoal, margin: '40px 0 14px', textWrap: 'balance' } as CSSProperties}>{COPY.heading}</h1>
        <p style={{ ...type.display4, ...enter(200), color: charcoalSoft, margin: '0 0 20px', maxWidth: 420 }}>{COPY.lead}</p>
        <p style={{ ...type.body, ...enter(300), color: charcoalSoft, margin: '0 0 36px', maxWidth: 420 }}>{COPY.body}</p>
      </div>
      <ul style={{ ...enter(400), listStyle: 'none', padding: 0, margin: '0 0 36px', background: '#FFFFFF', border: `1px solid ${line}`, borderRadius: 16 }}>
        {COPY.points.map((p, i) => (
          <li key={p.title} style={{ display: 'flex', gap: 14, alignItems: 'flex-start', padding: '18px 20px', borderTop: i ? `1px solid ${line}` : 'none' }}>
            <span aria-hidden style={{ width: 8, height: 8, borderRadius: 9999, background: accent, marginTop: 8, flexShrink: 0 }} />
            <div>
              <p style={{ ...type.ui, fontSize: 15, color: charcoal, margin: '0 0 2px' }}>{p.title}</p>
              <p style={{ ...type.body, fontSize: 15, color: charcoalSoft, margin: 0 }}>{p.text}</p>
            </div>
          </li>
        ))}
      </ul>
      <StartButton />
    </Page>
  )
}

// B: left-aligned and editorial. A larger heading, then the points as a
// list with hairlines: title on the left, text on the right from 640px.
function OptionB() {
  return (
    <Page width={560}>
      <Wordmark align="left" />
      <h1 style={{ ...type.display1, ...enter(100), color: charcoal, margin: '40px 0 18px', textWrap: 'balance' } as CSSProperties}>{COPY.heading}</h1>
      <p style={{ ...type.display4, ...enter(200), color: charcoalSoft, margin: '0 0 16px' }}>{COPY.lead}</p>
      <p style={{ ...type.body, ...enter(300), color: charcoalSoft, margin: '0 0 40px' }}>{COPY.body}</p>
      <dl className="ob-b-list" style={{ ...enter(400), margin: '0 0 40px', borderTop: `1px solid ${line}` }}>
        {COPY.points.map((p) => (
          <div key={p.title} className="ob-b-row" style={{ borderBottom: `1px solid ${line}`, padding: '18px 0' }}>
            <dt style={{ ...type.display4, color: charcoal, margin: 0 }}>{p.title}</dt>
            <dd style={{ ...type.body, fontSize: 15, color: charcoalSoft, margin: 0 }}>{p.text}</dd>
          </div>
        ))}
      </dl>
      <style dangerouslySetInnerHTML={{ __html: `
        .ob-b-row { display: grid; gap: 4px; }
        @media (min-width: 640px) { .ob-b-row { grid-template-columns: 200px 1fr; gap: 24px; align-items: baseline; } }
        @media (min-width: 640px) { .ob-b .ob-cta-inner { max-width: 320px; margin: 0; } .ob-b .ob-cta-inner p { text-align: left !important; } }
      ` }} />
      <div className="ob-b"><StartButton /></div>
    </Page>
  )
}

// C: what happens next. The three steps carry the page; the trust points
// shrink to one meta line under the button.
function OptionC() {
  return (
    <Page>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <Wordmark />
        <h1 style={{ ...type.display2, ...enter(100), color: charcoal, margin: '40px 0 14px', textWrap: 'balance' } as CSSProperties}>{COPY.heading}</h1>
        <p style={{ ...type.display4, ...enter(200), color: charcoalSoft, margin: '0 0 40px', maxWidth: 420 }}>{COPY.lead}</p>
      </div>
      <p style={{ ...type.meta, ...enter(300), margin: '0 0 16px' }}>What happens next</p>
      <ol style={{ ...enter(300), listStyle: 'none', padding: 0, margin: '0 0 40px', position: 'relative' }}>
        {COPY.steps.map((s, i) => (
          <li key={s.title} style={{ display: 'flex', gap: 16, alignItems: 'flex-start', paddingBottom: i < 2 ? 24 : 0, position: 'relative' }}>
            {i < 2 && <span aria-hidden style={{ position: 'absolute', left: 15, top: 34, bottom: 2, width: 1, background: line }} />}
            <span aria-hidden style={{ ...type.ui, width: 32, height: 32, borderRadius: 9999, border: `1px solid ${i === 0 ? charcoal : line}`, background: i === 0 ? charcoal : '#FFFFFF', color: i === 0 ? cream : charcoalSoft, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{i + 1}</span>
            <div style={{ paddingTop: 4 }}>
              <p style={{ ...type.ui, fontSize: 15, color: charcoal, margin: '0 0 2px' }}>{s.title}</p>
              <p style={{ ...type.body, fontSize: 15, color: charcoalSoft, margin: 0 }}>{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <StartButton meta="Built on tested psychology · Nothing shared or sold · We keep your place for 30 days" />
    </Page>
  )
}

export default function OnboardingOption({ v }: { v?: string }) {
  if (v === 'B') return <OptionB />
  if (v === 'C') return <OptionC />
  return <OptionA />
}
