'use client'

// Report lab: text-first weekly and monthly reviews. The same seeded person
// as /report/lab/review, five traits:
//   Alert (Anxiety)            standout days with tags and notes
//   Take-charge (Assertiveness) one standout day with a note, no tags
//   Energized (Activity Level) a flat mix
//   Steady (Self-Discipline)   a sustained 3-week direction
//   Aesthetic (Artistic Int.)  under 3 check-in days
// Every sentence comes from lib/known/reviewText.ts. No blobs, rings,
// tracks or bars. The monthly answer to "How does this sit with you?" is
// kept in memory only. Lab only.

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { type } from '@/lib/design/type'
import { checkInOptionWord } from '@/lib/known/checkInOptions'
import { type Day, type Position } from '@/lib/known/reviewRules'
import {
  cooccurrenceLines, monthCountsSentence, sustainedSentence, weekByWeekLine, weekSummary, type TraitWeek,
} from '@/lib/known/reviewText'
import { useTraitLibrary } from '@/components/known/practice/TraitLibraryLink'

const ink = '#262420', soft = '#56534D', muted = '#8C8A83', line = '#E5E1D5'
const WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const TAGS: Record<string, string> = { work: 'work', people: 'people', alone: 'time alone', sleep: 'sleep', other: 'something else' }
const tagLabel = (t: string) => TAGS[t] ?? t

type Seed = { facet: string; name: string; report: Position; week: (Position | null)[]; notes?: Record<number, string>; tags?: Record<number, string[]>; month: Position[][] }
const SEEDS: Seed[] = [
  { facet: 'Anxiety', name: 'Alert', report: 'mid', week: ['mid', 'high', 'mid', 'high', 'mid', 'mid', null],
    notes: { 1: 'Deadline moved up a day.', 3: 'Two meetings back to back.' }, tags: { 1: ['work'], 3: ['work', 'people'], 5: ['alone'] },
    month: [['mid', 'mid', 'high', 'mid', 'mid'], ['high', 'mid', 'high', 'mid', 'high', 'mid'], ['mid', 'high', 'high', 'mid', 'high'], ['mid', 'high', 'mid', 'high', 'mid', 'mid']] },
  { facet: 'Assertiveness', name: 'Take-charge', report: 'high', week: ['mid', 'mid', 'high', 'mid', null, 'mid', null], notes: { 2: 'Ran the workshop when the lead was out.' },
    month: [['high', 'mid', 'high', 'high'], ['mid', 'high', 'mid', 'mid', 'high'], ['mid', 'mid', 'high', 'mid'], ['mid', 'mid', 'high', 'mid', 'mid']] },
  { facet: 'Activity Level', name: 'Energized', report: 'high', week: ['low', 'mid', 'high', 'low', 'mid', 'high', null],
    month: [['high', 'high', 'mid', 'high'], ['mid', 'high', 'low', 'mid'], ['low', 'mid', 'high', 'mid', 'low'], ['low', 'mid', 'high', 'low', 'mid', 'high']] },
  { facet: 'Self-Discipline', name: 'Steady', report: 'mid', week: ['high', 'high', 'mid', 'high', 'high', null, null], notes: { 2: 'Skipped the run, too tired.' },
    month: [['mid', 'mid', 'low', 'mid'], ['high', 'high', 'mid', 'high'], ['high', 'mid', 'high', 'high', 'high'], ['high', 'high', 'mid', 'high', 'high']] },
  { facet: 'Artistic Interests', name: 'Aesthetic', report: 'high', week: [null, 'high', null, null, 'mid', null, null], month: [['high', 'mid'], ['high'], ['mid', 'high'], ['high', 'mid']] },
]
const weekOf = (s: Seed): Day[] => s.week.flatMap((p, i) => (p ? [{ date: `2026-10-${19 + i}`, weekday: WD[i], position: p, note: s.notes?.[i] ?? null, tags: s.tags?.[i] ?? [] }] : []))
const TRAITS: TraitWeek[] = SEEDS.map((s) => ({ facet: s.facet, name: s.name, report: s.report, days: weekOf(s) }))
const monthOf = (s: Seed): Day[] => s.month.flatMap((wk, wi) => wk.map((p, i) => ({ date: `w${wi}-${i}`, weekday: '', position: p, tags: s.facet === 'Anxiety' && p === 'high' && i !== 2 ? ['work'] : [] })))

const Toggle = ({ open, onClick, children }: { open: boolean; onClick: () => void; children: ReactNode }) => (
  <button type="button" aria-expanded={open} onClick={onClick} style={{ ...type.ui, color: ink, background: 'none', border: 0, padding: 0, minHeight: 44, cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3 }}>
    {children}
  </button>
)

function Notes({ notes }: { notes: Day[] }) {
  return <>{notes.map((d) => <p key={d.date} style={{ ...type.body, color: soft, margin: '4px 0 0' }}><span style={{ ...type.meta }}>{d.weekday}: </span>{d.note}</p>)}</>
}

/** Every day of the week, each trait's answer, tags and note. */
function EachDay() {
  return (
    <ul style={{ listStyle: 'none', margin: '4px 0 0', padding: 0 }}>
      {WD.map((d, i) => {
        const items = SEEDS.flatMap((s) => (s.week[i] ? [{ s, p: s.week[i]!, tags: s.tags?.[i] ?? [], note: s.notes?.[i] }] : []))
        return (
          <li key={d} style={{ padding: '8px 0', borderTop: `1px solid ${line}` }}>
            <p style={{ ...type.meta, margin: 0 }}>{d}</p>
            {items.length === 0
              ? <p style={{ ...type.body, color: muted, margin: 0 }}>No check-in</p>
              : <p style={{ ...type.body, color: ink, margin: 0 }}>{items.map((x) => `${x.s.name}: ${checkInOptionWord(x.s.facet, x.p)}${x.tags.length ? ` (${x.tags.map(tagLabel).join(', ')})` : ''}`).join(' · ')}</p>}
          </li>
        )
      })}
    </ul>
  )
}

/** Weekly T1: the summary as one paragraph, then the standout days and the question. */
function WeeklyParagraph() {
  const s = weekSummary(TRAITS, tagLabel)
  const [more, setMore] = useState(false)
  const [days, setDays] = useState(false)
  return (
    <div>
      <p style={{ ...type.meta, margin: 0 }}>Oct 19 – Oct 25</p>
      <h1 style={{ ...type.display2, color: ink, margin: '2px 0 14px' }}>Your week</h1>
      <p style={{ ...type.body, color: ink, margin: 0 }}>{s.comparisons.join(' ')}</p>
      {s.reminder && <p style={{ ...type.meta, margin: '8px 0 0' }}>{s.reminder}</p>}
      {s.notable && (
        <div style={{ marginTop: 18 }}>
          <p style={{ ...type.body, color: ink, margin: 0 }}>{s.notable.sentence}{s.notable.tagLine ? ` ${s.notable.tagLine}` : ''}</p>
          <Notes notes={s.notable.notes} />
          <p style={{ ...type.display4, color: ink, margin: '14px 0 0' }}>{s.notable.question}</p>
        </div>
      )}
      <div style={{ display: 'flex', gap: 20, marginTop: 10 }}>
        {s.more.length > 0 && <Toggle open={more} onClick={() => setMore(!more)}>More ({s.more.length})</Toggle>}
        <Toggle open={days} onClick={() => setDays(!days)}>Each day</Toggle>
      </div>
      {more && s.more.map((m) => (
        <div key={m.trait.facet} style={{ marginTop: 8 }}>
          <p style={{ ...type.body, color: ink, margin: 0 }}>{m.sentence}{m.tagLine ? ` ${m.tagLine}` : ''}</p>
          <Notes notes={m.notes} />
        </div>
      ))}
      {days && <EachDay />}
      <p style={{ ...type.meta, margin: '18px 0 0' }}><Link href="/practice/manage" style={{ textDecoration: 'underline' }}>Change your traits</Link></p>
    </div>
  )
}

/** Weekly T2: one line per trait, the standout days set off with a rule, the question last. */
function WeeklyLines() {
  const s = weekSummary(TRAITS, tagLabel)
  const [more, setMore] = useState(false)
  const [days, setDays] = useState(false)
  return (
    <div>
      <p style={{ ...type.meta, margin: 0 }}>Oct 19 – Oct 25</p>
      <h1 style={{ ...type.display2, color: ink, margin: '2px 0 10px' }}>Your week</h1>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {s.comparisons.map((c) => <li key={c} style={{ ...type.body, color: ink, padding: '7px 0', borderBottom: `1px solid ${line}` }}>{c}</li>)}
      </ul>
      {s.reminder && <p style={{ ...type.meta, margin: '8px 0 0' }}>{s.reminder}</p>}
      {s.notable && (
        <div style={{ marginTop: 18, paddingLeft: 14, borderLeft: `2px solid ${ink}` }}>
          <p style={{ ...type.body, color: ink, margin: 0 }}>{s.notable.sentence}</p>
          {s.notable.tagLine && <p style={{ ...type.meta, margin: '2px 0 0' }}>{s.notable.tagLine}</p>}
          <Notes notes={s.notable.notes} />
          <p style={{ ...type.display4, color: ink, margin: '12px 0 0' }}>{s.notable.question}</p>
        </div>
      )}
      <div style={{ display: 'flex', gap: 20, marginTop: 10 }}>
        {s.more.length > 0 && <Toggle open={more} onClick={() => setMore(!more)}>More ({s.more.length})</Toggle>}
        <Toggle open={days} onClick={() => setDays(!days)}>Each day</Toggle>
      </div>
      {more && s.more.map((m) => (
        <div key={m.trait.facet} style={{ marginTop: 8, paddingLeft: 14, borderLeft: `2px solid ${line}` }}>
          <p style={{ ...type.body, color: ink, margin: 0 }}>{m.sentence}</p>
          {m.tagLine && <p style={{ ...type.meta, margin: '2px 0 0' }}>{m.tagLine}</p>}
          <Notes notes={m.notes} />
        </div>
      ))}
      {days && <EachDay />}
      <p style={{ ...type.meta, margin: '18px 0 0' }}><Link href="/practice/manage" style={{ textDecoration: 'underline' }}>Change your traits</Link></p>
    </div>
  )
}

/** Monthly: per trait, counts, week by week, co-occurrence, sustained, then the optional question. */
function MonthTrait({ s }: { s: Seed }) {
  const lib = useTraitLibrary()
  const [answer, setAnswer] = useState<'fine' | 'shift' | null>(null) // memory only, not stored
  const days = monthOf(s)
  const sus = sustainedSentence(s.facet, s.month.map((wk) => wk.map((position) => ({ position }))))
  const choice = (k: 'fine' | 'shift', label: string) => (
    <button type="button" aria-pressed={answer === k} onClick={() => setAnswer(k)} style={{ ...type.ui, minHeight: 40, padding: '0 14px', borderRadius: 999, border: `1px solid ${answer === k ? ink : '#DAD3C3'}`, background: answer === k ? ink : '#FFFFFF', color: answer === k ? '#F7F4ED' : ink, cursor: 'pointer' }}>{label}</button>
  )
  return (
    <section style={{ padding: '18px 0', borderTop: `1px solid ${line}` }}>
      <h2 className="font-trait italic font-semibold" style={{ fontSize: 22, lineHeight: 1.2, color: ink, margin: '0 0 6px' }}>{s.name}</h2>
      <p style={{ ...type.body, color: ink, margin: 0 }}>{monthCountsSentence(s.facet, days, s.report)}</p>
      <p style={{ ...type.body, color: soft, margin: '4px 0 0' }}>{weekByWeekLine(s.facet, s.month.map((wk) => wk.map((position) => ({ position }))))}</p>
      {cooccurrenceLines(s.facet, days, tagLabel).map((l) => <p key={l} style={{ ...type.body, color: soft, margin: '4px 0 0' }}>{l}</p>)}
      {sus && <p style={{ ...type.body, color: soft, margin: '4px 0 0' }}>{sus}</p>}
      <p style={{ ...type.ui, color: ink, margin: '12px 0 8px' }}>How does this sit with you? <span style={{ color: muted, fontWeight: 400 }}>Optional</span></p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{choice('fine', 'Fine as it is')}{choice('shift', "I'd like it to shift")}</div>
      {answer === 'shift' && lib[s.facet] && (
        <Link href={lib[s.facet]} style={{ ...type.ui, color: ink, textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>Read about this trait</Link>
      )}
    </section>
  )
}

function Monthly() {
  return (
    <div>
      <p style={{ ...type.meta, margin: 0 }}>Oct 1 – Oct 28 · 4 weeks</p>
      <h1 style={{ ...type.display2, color: ink, margin: '2px 0 10px' }}>Your 4 weeks</h1>
      {SEEDS.map((s) => <MonthTrait key={s.facet} s={s} />)}
      <p style={{ ...type.meta, margin: '14px 0 0' }}><Link href="/practice/manage" style={{ textDecoration: 'underline' }}>Change your traits</Link></p>
    </div>
  )
}

const Frame = ({ title, note, children }: { title: string; note: string; children: ReactNode }) => (
  <section style={{ width: 400, maxWidth: '100%' }}>
    <h2 style={{ ...type.display4, color: ink, margin: '0 0 4px' }}>{title}</h2>
    <p style={{ ...type.meta, margin: '0 0 10px' }}>{note}</p>
    <div style={{ background: '#F7F4ED', border: '1px solid rgba(38,36,32,0.12)', borderRadius: 24, padding: '24px 20px' }}>{children}</div>
  </section>
)

export default function ReviewTextBoard() {
  return (
    <main style={{ minHeight: '100vh', background: '#EFEBE2', padding: '28px 16px 64px' }}>
      <div style={{ maxWidth: 1300, margin: '0 auto' }}>
        <h1 style={{ ...type.display2, color: ink, margin: '0 0 6px', textAlign: 'center' }}>Weekly and monthly review, text first</h1>
        <p style={{ ...type.body, color: soft, margin: '0 auto 24px', maxWidth: 720, textAlign: 'center' }}>
          One seeded person, five traits: standout days with tags (Alert), one standout day with a note (Take-charge), a flat mix (Energized), a 3-week direction (Steady) and under 3 check-in days (Aesthetic).
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, justifyContent: 'center', alignItems: 'flex-start' }}>
          <Frame title="Weekly T1" note="One paragraph, then the standout days and the question."><WeeklyParagraph /></Frame>
          <Frame title="Weekly T2" note="One line per trait, the standout days set off, the question last."><WeeklyLines /></Frame>
          <Frame title="Monthly" note="Per trait, short; the question answer stays in memory."><Monthly /></Frame>
        </div>
      </div>
    </main>
  )
}
