'use client'

// Report lab: options for the weekly and monthly reviews. One seeded person
// following five traits, one scenario each:
//   Anxiety            standout days with tags and notes
//   Assertiveness      notes, no tags
//   Activity Level     a flat mix
//   Self-Discipline    a sustained 3-week direction (with the library link)
//   Artistic Interests under 3 check-ins (no card, a reminder about the system)
// Every line is computed by lib/known/reviewRules.ts from these check-ins and
// the trait words. Lab only; nothing here is stored.

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { type } from '@/lib/design/type'
import { checkInOptionWord, getCheckInPrompt } from '@/lib/known/checkInOptions'
import {
  POSITIONS, TRAIT_WEEK_MIN, cooccurrence, counts, isMostly, reflectionLine, relativeToReport, standoutDays, standoutTagLine,
  sustained, sustainedLine, weekResultLine, type Day, type Position,
} from '@/lib/known/reviewRules'
import { SmallBlob, TraitHeading, traitColour } from '@/components/known/practice/TraitVisuals'
import { useTraitLibrary } from '@/components/known/practice/TraitLibraryLink'

const ink = '#262420', soft = '#56534D', muted = '#8C8A83', line = '#E5E1D5'
const WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const TAGS: Record<string, string> = { work: 'work', people: 'people', alone: 'time alone', sleep: 'sleep', other: 'something else' }

// ── Seeded scenarios ──────────────────────────────────────────────────────────
type Seed = { facet: string; word: string; report: Position; week: (Position | null)[]; notes?: Record<number, string>; tags?: Record<number, string[]>; month: Position[][] }
const S: Seed[] = [
  { facet: 'Anxiety', word: 'Alert', report: 'mid',
    week: ['mid', 'high', 'mid', 'high', 'mid', 'mid', null],
    notes: { 1: 'Deadline moved up a day.', 3: 'Two meetings back to back.' }, tags: { 1: ['work'], 3: ['work', 'people'], 5: ['alone'] },
    month: [['mid', 'mid', 'high', 'mid', 'mid'], ['high', 'mid', 'high', 'mid', 'high', 'mid'], ['mid', 'high', 'high', 'mid', 'high'], ['mid', 'high', 'mid', 'high', 'mid', 'mid']] },
  { facet: 'Assertiveness', word: 'Take-charge', report: 'high',
    week: ['mid', 'mid', 'high', 'mid', null, 'mid', null], notes: { 2: 'Ran the workshop when the lead was out.', 5: 'Quiet day at home.' },
    month: [['high', 'mid', 'high', 'high'], ['mid', 'high', 'mid', 'mid', 'high'], ['mid', 'mid', 'high', 'mid'], ['mid', 'mid', 'high', 'mid', 'mid']] },
  { facet: 'Activity Level', word: 'Energized', report: 'high',
    week: ['low', 'mid', 'high', 'low', 'mid', 'high', null],
    month: [['high', 'high', 'mid', 'high'], ['mid', 'high', 'low', 'mid'], ['low', 'mid', 'high', 'mid', 'low'], ['low', 'mid', 'high', 'low', 'mid', 'high']] },
  { facet: 'Self-Discipline', word: 'Disciplined', report: 'mid',
    week: ['high', 'high', 'mid', 'high', 'high', null, null], notes: { 2: 'Skipped the run, too tired.' },
    month: [['mid', 'mid', 'low', 'mid'], ['high', 'high', 'mid', 'high'], ['high', 'mid', 'high', 'high', 'high'], ['high', 'high', 'mid', 'high', 'high']] },
  { facet: 'Artistic Interests', word: 'Aesthetic', report: 'high', week: [null, 'high', null, null, 'mid', null, null], month: [['high', 'mid'], ['high'], ['mid', 'high'], ['high', 'mid']] },
]
const weekDays = (s: Seed): Day[] => s.week.flatMap((p, i) => (p ? [{ date: `2026-10-${19 + i}`, weekday: WD[i], position: p, note: s.notes?.[i] ?? null, tags: s.tags?.[i] ?? [] }] : []))
const monthDays = (s: Seed): Day[] => s.month.flatMap((w, wi) => w.map((p, i) => ({ date: `w${wi}d${i}`, weekday: '', position: p, tags: s.facet === 'Anxiety' && p === 'high' && i !== 2 ? ['work'] : [], note: null })))

// ── Pieces ────────────────────────────────────────────────────────────────────
/** The three positions; the week's check-ins as blobs in their column; a hollow ring marks the report. */
function Scale({ facet, days, report, compact }: { facet: string; days: { position: Position }[]; report: Position; compact?: boolean }) {
  const c = counts(days)
  return (
    <div role="img" aria-label={`${POSITIONS.map((p) => `${c[p]} ${checkInOptionWord(facet, p)}`).join(', ')}. Your report: ${checkInOptionWord(facet, report)}.`} style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6, marginTop: 12 }}>
      {POSITIONS.map((p) => (
        <div key={p} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <div style={{ position: 'relative', minHeight: compact ? 30 : 40, width: '100%', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'center', gap: 0, borderRadius: 999, boxShadow: p === report ? `inset 0 0 0 1.5px ${ink}` : 'none', padding: '4px 6px' }}>
            {Array.from({ length: c[p] }, (_, i) => <SmallBlob key={i} facet={facet} size={compact ? 20 : 24} />)}
          </div>
          <span style={{ ...type.meta, textAlign: 'center', lineHeight: 1.25 }}>{checkInOptionWord(facet, p)} <span style={{ color: ink }}>{c[p]}</span>{p === report && <><br /><span style={{ color: ink }}>your report</span></>}</span>
        </div>
      ))}
    </div>
  )
}

function Evidence({ facet, days }: { facet: string; days: Day[] }) {
  return (
    <details style={{ marginTop: 12 }}>
      <summary style={{ ...type.ui, color: soft, cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' }}>Each day</summary>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {days.map((d) => (
          <li key={d.date} style={{ display: 'flex', gap: 10, padding: '8px 0', borderTop: `1px solid ${line}` }}>
            <span style={{ ...type.meta, width: 84, flexShrink: 0 }}>{d.weekday}</span>
            <span style={{ ...type.body, color: ink }}>{checkInOptionWord(facet, d.position)}{d.tags?.length ? <span style={{ ...type.meta }}> · {d.tags.map((t) => TAGS[t]).join(', ')}</span> : null}{d.note && <span style={{ display: 'block', color: soft }}>{d.note}</span>}</span>
          </li>
        ))}
      </ul>
    </details>
  )
}

function Reflection({ facet, days }: { facet: string; days: Day[] }) {
  const q = reflectionLine(facet, days)
  if (!q) return null
  const outs = standoutDays(days)
  const tagLine = standoutTagLine(days, (t) => TAGS[t])
  const notes = outs.filter((d) => d.note)
  return (
    <div style={{ marginTop: 14, paddingLeft: 14, borderLeft: `2px solid ${line}` }}>
      <p style={{ ...type.body, color: ink, margin: 0 }}>{q}</p>
      {tagLine && <p style={{ ...type.meta, margin: '6px 0 0' }}>{tagLine}</p>}
      {notes.map((d) => <p key={d.date} style={{ ...type.body, color: soft, margin: '6px 0 0' }}><span style={{ ...type.meta }}>{d.weekday}: </span>{d.note}</p>)}
    </div>
  )
}

function Sustained({ facet, weeks }: { facet: string; weeks: Position[][] }) {
  const lib = useTraitLibrary()
  const s = sustained(weeks.map((w) => w.map((position) => ({ position }))))
  if (!s) return null
  return (
    <div style={{ marginTop: 14, padding: '12px 14px', borderRadius: 12, background: '#EFEBDF' }}>
      <p style={{ ...type.body, color: ink, margin: 0 }}>{sustainedLine(facet, s)}</p>
      {lib[facet] && <Link href={lib[facet]} style={{ ...type.ui, color: ink, textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>What can help with this</Link>}
    </div>
  )
}

function WeeklyTrait({ s, compact }: { s: Seed; compact?: boolean }) {
  const days = weekDays(s)
  const mostly = isMostly(days)
  const rel = mostly ? relativeToReport(s.facet, mostly, s.report) : null
  return (
    <section style={{ padding: '22px 0', borderTop: `1px solid ${line}` }}>
      <TraitHeading facet={s.facet} name={s.word} size={22} />
      <p style={{ ...type.display4, color: ink, margin: '10px 0 0' }}>{weekResultLine(s.facet, days)}</p>
      {rel && <p style={{ ...type.meta, margin: '4px 0 0' }}>{rel}</p>}
      <Scale facet={s.facet} days={days} report={s.report} compact={compact} />
      <Reflection facet={s.facet} days={days} />
      <Sustained facet={s.facet} weeks={s.month} />
      <Evidence facet={s.facet} days={days} />
    </section>
  )
}

function WeeklyOption({ withStrip }: { withStrip?: boolean }) {
  const shown = S.filter((s) => weekDays(s).length >= TRAIT_WEEK_MIN)
  const hidden = S.length - shown.length
  return (
    <div>
      <p style={{ ...type.meta, margin: 0 }}>Oct 19 – Oct 25</p>
      <h1 style={{ ...type.display2, color: ink, margin: '2px 0 12px' }}>Your week</h1>
      {withStrip && (
        <div aria-label="Days you checked in" style={{ display: 'flex', justifyContent: 'space-between', margin: '0 0 8px' }}>
          {WD.map((d, i) => {
            const on = S.some((s) => s.week[i])
            return (
              <div key={d} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, width: 36 }}>
                {on ? <SmallBlob facet="x" size={24} colour={[35, 20, 70]} /> : <span style={{ width: 24, height: 24, borderRadius: '50%', boxShadow: `inset 0 0 0 1.5px ${line}` }} />}
                <span style={{ fontSize: 11, color: muted }}>{d[0]}</span>
              </div>
            )
          })}
        </div>
      )}
      {shown.map((s) => <WeeklyTrait key={s.facet} s={s} compact={withStrip} />)}
      {hidden > 0 && (
        <p style={{ ...type.meta, margin: '8px 0 0', paddingTop: 14, borderTop: `1px solid ${line}` }}>
          A trait shows here once it has check-ins on {TRAIT_WEEK_MIN} days of the week.
        </p>
      )}
      <p style={{ ...type.meta, margin: '18px 0 0' }}><Link href="/practice/manage" style={{ textDecoration: 'underline' }}>Change your traits</Link></p>
    </div>
  )
}

/** Each week as a blob on the same three positions: the drift over the month. */
function Drift({ facet, weeks, report }: { facet: string; weeks: Position[][]; report: Position }) {
  const at = (w: Position[]) => w.reduce((n, p) => n + POSITIONS.indexOf(p), 0) / w.length / 2 // 0 low, 1 high
  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '64px 1fr', rowGap: 4, alignItems: 'center' }}>
        <span />
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>{POSITIONS.map((p) => <span key={p} style={{ ...type.meta, color: p === report ? ink : muted }}>{checkInOptionWord(facet, p)}</span>)}</div>
        {weeks.map((w, i) => (
          <div key={i} style={{ display: 'contents' }}>
            <span style={{ ...type.meta }}>Week {i + 1}</span>
            <div style={{ position: 'relative', height: 30 }}>
              {w.length >= TRAIT_WEEK_MIN && <div style={{ position: 'absolute', left: 0, right: 0, top: 14, height: 2, background: line, borderRadius: 1 }} />}
              <span style={{ position: 'absolute', left: `${POSITIONS.indexOf(report) * 50}%`, top: 4, width: 22, height: 22, marginLeft: -11, borderRadius: '50%', boxShadow: `inset 0 0 0 1.5px ${ink}` }} />
              {w.length >= TRAIT_WEEK_MIN
                ? <span style={{ position: 'absolute', left: `calc(${at(w) * 100}% - 13px)`, top: 2 }}><SmallBlob facet={facet} size={26} /></span>
                : <span style={{ position: 'absolute', left: 0, top: 6, ...type.meta }}>fewer than {TRAIT_WEEK_MIN} check-ins</span>}
            </div>
          </div>
        ))}
      </div>
      <p style={{ ...type.meta, margin: '6px 0 0' }}>Hollow ring: your report.</p>
    </div>
  )
}

/** Counts as one segmented line. */
function Segments({ facet, days }: { facet: string; days: { position: Position }[] }) {
  const c = counts(days)
  const [h, s, l] = traitColour(facet) as [number, number, number]
  const shade: Record<Position, string> = { low: `hsl(${h} ${s}% ${Math.min(92, l + 16)}%)`, mid: `hsl(${h} ${s}% ${l}%)`, high: `hsl(${h} ${Math.min(90, s + 10)}% ${Math.max(30, l - 18)}%)` }
  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: 'flex', height: 10, borderRadius: 999, overflow: 'hidden', gap: 2 }}>
        {POSITIONS.filter((p) => c[p]).map((p) => <span key={p} style={{ flex: c[p], background: shade[p] }} />)}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
        {POSITIONS.map((p) => <span key={p} style={{ ...type.meta }}>{checkInOptionWord(facet, p)} {c[p]}</span>)}
      </div>
    </div>
  )
}

function MonthlyTrait({ s }: { s: Seed }) {
  const days = monthDays(s)
  const mostly = isMostly(days)
  const c = counts(days)
  const head = mostly
    ? `Mostly ${checkInOptionWord(s.facet, mostly)} over these 4 weeks.`
    : `A mix over these 4 weeks: ${[...POSITIONS].sort((a, b) => c[b] - c[a]).filter((p) => c[p]).map((p) => `${c[p]} ${checkInOptionWord(s.facet, p)}`).join(', ')}.`
  const rel = mostly ? relativeToReport(s.facet, mostly, s.report) : null
  const co = POSITIONS.map((p) => ({ p, c: cooccurrence(days, p) })).filter((x) => x.c)
  const notesBy = s.notes ? POSITIONS.map((p) => ({ p, notes: weekDays(s).filter((d) => d.position === p && d.note) })).filter((x) => x.notes.length) : []
  return (
    <section style={{ padding: '22px 0', borderTop: `1px solid ${line}` }}>
      <TraitHeading facet={s.facet} name={s.word} size={22} />
      <p style={{ ...type.display4, color: ink, margin: '10px 0 0' }}>{head}</p>
      {rel && <p style={{ ...type.meta, margin: '4px 0 0' }}>{rel}</p>}
      <Drift facet={s.facet} weeks={s.month} report={s.report} />
      <Segments facet={s.facet} days={days} />
      {co.map(({ p, c: x }) => (
        <p key={p} style={{ ...type.body, color: soft, margin: '12px 0 0' }}>
          {checkInOptionWord(s.facet, p)} tends to come with {TAGS[x!.tag]}: on {x!.withTag} of {x!.total} {checkInOptionWord(s.facet, p)} days you tagged {TAGS[x!.tag]}.
        </p>
      ))}
      <Sustained facet={s.facet} weeks={s.month} />
      {notesBy.map((x) => (
        <div key={x.p} style={{ marginTop: 12 }}>
          <p style={{ ...type.meta, margin: 0 }}>On days you chose {checkInOptionWord(s.facet, x.p)}</p>
          {x.notes.map((d) => <p key={d.date} style={{ ...type.body, color: soft, margin: '4px 0 0' }}>{d.note}</p>)}
        </div>
      ))}
    </section>
  )
}

function MonthlyOption() {
  return (
    <div>
      <p style={{ ...type.meta, margin: 0 }}>Oct 1 – Oct 28 · 4 weeks</p>
      <h1 style={{ ...type.display2, color: ink, margin: '2px 0 12px' }}>Your 4 weeks</h1>
      {S.map((s) => <MonthlyTrait key={s.facet} s={s} />)}
      <p style={{ ...type.meta, margin: '18px 0 0' }}><Link href="/practice/manage" style={{ textDecoration: 'underline' }}>Change your traits</Link></p>
    </div>
  )
}

/** The proposed optional tags on the check-in, after the answer. */
function CheckInTags() {
  const prompt = getCheckInPrompt('Anxiety')
  const [on, setOn] = useState<string[]>([])
  return (
    <div>
      <p style={{ ...type.body, color: soft, margin: '0 0 10px' }}>{prompt.question}</p>
      <div style={{ padding: '14px 16px', borderRadius: 12, border: '1.5px solid #D85A30', background: '#FBEEE8', ...type.body, color: ink }}>{prompt.options[1].label}</div>
      <p style={{ ...type.ui, color: ink, margin: '18px 0 2px' }}>Anything it came with? <span style={{ color: muted, fontWeight: 400 }}>Optional</span></p>
      <p style={{ ...type.meta, margin: '0 0 10px' }}>Tap any that fit. It helps your reviews spot what tends to come together.</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {Object.entries({ work: 'Work', people: 'People', alone: 'Time alone', sleep: 'Sleep', other: 'Something else' }).map(([k, label]) => {
          const sel = on.includes(k)
          return <button key={k} type="button" aria-pressed={sel} onClick={() => setOn(sel ? on.filter((x) => x !== k) : [...on, k])} style={{ ...type.ui, minHeight: 40, padding: '0 14px', borderRadius: 999, border: `1px solid ${sel ? ink : '#DAD3C3'}`, background: sel ? ink : '#FFFFFF', color: sel ? '#F7F4ED' : ink, cursor: 'pointer' }}>{label}</button>
        })}
      </div>
      <p style={{ ...type.meta, margin: '14px 0 0' }}>Add a note</p>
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

export default function ReviewBoard() {
  return (
    <main style={{ minHeight: '100vh', background: '#EFEBE2', padding: '28px 16px 64px' }}>
      <div style={{ maxWidth: 1300, margin: '0 auto' }}>
        <h1 style={{ ...type.display2, color: ink, margin: '0 0 6px', textAlign: 'center' }}>Weekly and monthly review</h1>
        <p style={{ ...type.body, color: soft, margin: '0 auto 24px', maxWidth: 720, textAlign: 'center' }}>
          One seeded person, five traits: standout days with tags (Alert), notes without tags (Take-charge), a flat mix (Energized), a 3-week direction (Disciplined) and under 3 check-ins (Aesthetic). Every line is computed from the check-ins.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, justifyContent: 'center', alignItems: 'flex-start' }}>
          <Frame title="Weekly A" note="Per trait: result, reflection, notes and tags, one scale."><WeeklyOption /></Frame>
          <Frame title="Weekly B" note="The same, with a compact seven-day strip on top."><WeeklyOption withStrip /></Frame>
          <Frame title="Monthly" note="Drift by week, counts as one line, notes by position."><MonthlyOption /></Frame>
          <Frame title="Check-in: optional tags" note="Proposed: after the answer, skippable, none selected by default."><CheckInTags /></Frame>
        </div>
      </div>
    </main>
  )
}
