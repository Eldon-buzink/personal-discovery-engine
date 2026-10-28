'use client'

// Report lab: a daily affirmation card for the practice home, built from the
// traits the person follows, with the report's blob visual (BlobCluster, on
// the shared blob clock). One trait per day, rotating through the active
// ones. Three designs, shown in place above today's check-in card:
//   A  one trait: today's blob, large, with its word inside
//   B  all of them: today's in the middle, the others breathing around it
//   C  compact: a small blob beside the line, so the page barely grows
// Voice: "you" or "I". Copy is draft ([LAB COPY]) for the example person's
// four traits. Lab only.

import { useState } from 'react'
import { type } from '@/lib/design/type'
import { BlobCluster } from '@/components/known/report/BlobCluster'
import { CLUSTER_COLOURS } from '@/lib/known/blobColour'
import { domainOf } from '@/lib/known/traitOrder'

type Voice = 'you' | 'i'
const TRAITS = [
  { facet: 'Assertiveness', word: 'Take-charge', strength: 2,
    you: 'You can set the direction today. Leave room for one other voice too.',
    i: 'I can set the direction today, and leave room for one other voice.' },
  { facet: 'Activity Level', word: 'Energized', strength: 1.6,
    you: 'You like a full day. Give your best pace to the one thing that matters most.',
    i: "I like a full day. I'll give my best pace to the one thing that matters most." },
  { facet: 'Artistic Interests', word: 'Aesthetic', strength: 1.4,
    you: 'Beauty feeds you. Look for one thing today that you find lovely.',
    i: "Beauty feeds me. I'll look for one thing today that I find lovely." },
  { facet: 'Emotionality', word: 'Sensitive', strength: 1.2,
    you: 'You feel things fully. Let that tell you what matters today.',
    i: "I feel things fully. I'll let that tell me what matters today." },
]
const colourOf = (t: { facet: string }) => CLUSTER_COLOURS[domainOf(t.facet) ?? 'Neuroticism']

const ink = '#262420', soft = '#56534D', line = '#E5E1D5', cream = '#F7F4ED'
const Card = ({ children }: { children: React.ReactNode }) => (
  <div style={{ padding: 18, borderRadius: 14, background: '#FFFFFF', border: `1px solid ${line}` }}>{children}</div>
)
const Line = ({ text, center }: { text: string; center?: boolean }) => (
  <p style={{ ...type.display4, color: ink, margin: 0, textAlign: center ? 'center' : 'left' }}>[LAB COPY] {text}</p>
)

function DesignA({ t, voice }: { t: (typeof TRAITS)[number]; voice: Voice }) {
  return (
    <Card>
      <p style={{ ...type.meta, margin: '0 0 2px', textAlign: 'center' }}>For today</p>
      <div style={{ margin: '-8px -18px 0' }}>
        <BlobCluster traits={[t]} hueOf={colourOf} onSelect={() => {}} labelsInside readability="light" />
      </div>
      <Line text={t[voice]} center />
    </Card>
  )
}

function DesignB({ day, voice }: { day: number; voice: Voice }) {
  const order = [...TRAITS.slice(day), ...TRAITS.slice(0, day)]
  return (
    <Card>
      <p style={{ ...type.meta, margin: '0 0 2px', textAlign: 'center' }}>For today</p>
      <div style={{ maxWidth: 340, margin: '0 auto' }}>
        <BlobCluster traits={order} hueOf={colourOf} onSelect={() => {}} labelsInside readability="light" satellites="breathe" />
      </div>
      <Line text={order[0][voice]} center />
    </Card>
  )
}

function DesignC({ t, voice }: { t: (typeof TRAITS)[number]; voice: Voice }) {
  return (
    <Card>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        {/* The cluster draws on a wide canvas; a 220px one, cropped to an
            84px square around its centre, gives a blob about 80px across. */}
        <div style={{ width: 84, height: 84, flexShrink: 0, position: 'relative', pointerEvents: 'none' }} aria-hidden="true">
          <div style={{ position: 'absolute', width: 220, left: -68, top: -28 }}>
            <BlobCluster traits={[{ ...t, word: '' }]} hueOf={colourOf} onSelect={() => {}} />
          </div>
        </div>
        <div>
          <p className="font-trait italic font-semibold" style={{ fontSize: 20, lineHeight: 1.2, color: ink, margin: '0 0 4px' }}>{t.word}</p>
          <p style={{ ...type.body, color: soft, margin: 0 }}>[LAB COPY] {t[voice]}</p>
        </div>
      </div>
    </Card>
  )
}

function HomeTop({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ background: cream, padding: '28px 20px', borderRadius: 24, border: '1px solid rgba(38,36,32,0.12)' }}>
      <p style={{ ...type.meta, margin: '0 0 4px' }}>Your practice</p>
      <p style={{ ...type.display2, color: ink, margin: '0 0 18px' }}>What you&apos;re noticing</p>
      {children}
      <div style={{ marginTop: 14 }}>
        <Card>
          <p style={{ ...type.display4, color: ink, margin: 0 }}>Today&apos;s check-in</p>
          <p style={{ ...type.body, color: soft, margin: '6px 0 14px' }}>One question for each of your 4 traits. About a minute.</p>
          <div style={{ ...type.ui, textAlign: 'center', padding: 13, borderRadius: 8, background: ink, color: cream }}>Check in for today</div>
        </Card>
      </div>
    </div>
  )
}

export default function AffirmationBoard() {
  const [voice, setVoice] = useState<Voice>('you')
  const [day, setDay] = useState(0)
  const t = TRAITS[day]
  const chip = (on: boolean): React.CSSProperties => ({ ...type.ui, minHeight: 40, padding: '0 14px', borderRadius: 999, border: `1px solid ${on ? ink : line}`, background: on ? ink : '#FFFFFF', color: on ? cream : ink, cursor: 'pointer' })
  return (
    <main style={{ minHeight: '100vh', background: '#EFEBE2', padding: '28px 16px 64px' }}>
      <div style={{ maxWidth: 1240, margin: '0 auto' }}>
        <h1 style={{ ...type.display2, color: ink, margin: '0 0 6px', textAlign: 'center' }}>Daily affirmation card</h1>
        <p style={{ ...type.body, color: soft, margin: '0 auto 16px', maxWidth: 640, textAlign: 'center' }}>
          One trait a day from the ones this person follows, shown at the top of the practice home. Three designs, same line.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 8 }}>
          {(['you', 'i'] as Voice[]).map((v) => <button key={v} type="button" style={chip(voice === v)} onClick={() => setVoice(v)}>{v === 'you' ? '"You" voice' : '"I" voice'}</button>)}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginBottom: 24 }}>
          {TRAITS.map((x, i) => <button key={x.facet} type="button" style={chip(day === i)} onClick={() => setDay(i)}>Day {i + 1}: {x.word}</button>)}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, justifyContent: 'center', alignItems: 'flex-start' }}>
          {[
            { k: 'A', title: 'A. One trait, one blob', el: <DesignA t={t} voice={voice} /> },
            { k: 'B', title: "B. All four, today's in the middle", el: <DesignB day={day} voice={voice} /> },
            { k: 'C', title: 'C. Compact', el: <DesignC t={t} voice={voice} /> },
          ].map((d) => (
            <section key={d.k} style={{ width: 380, maxWidth: '100%' }}>
              <h2 style={{ ...type.display4, color: ink, margin: '0 0 10px' }}>{d.title}</h2>
              <HomeTop>{d.el}</HomeTop>
            </section>
          ))}
        </div>
      </div>
    </main>
  )
}
