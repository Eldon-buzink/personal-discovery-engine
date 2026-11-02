'use client'

// Report lab: a trait of your own, as the user meets it: Manage (Add your
// own, the three starters, at the cap), the way in from a finding, the
// creation form with a live preview, the check-in, the week and month
// reviews, and Manage with it added. The demo trait is Connected. Nothing is
// stored. All copy is [LAB COPY]. Lab only.

import { useState, type ReactNode } from 'react'
import { type, color } from '@/lib/design/type'
import { ACTIVE_FACET_CAP } from '@/lib/known/practiceConfig'
import { detectFindings, headline, type CheckDay, type Finding } from '@/lib/known/findings'
import { counts } from '@/lib/known/reviewRules'
import { ORDER, TAG_WORD, findingSentence } from '@/lib/known/reviewLoop'
import ManageRow from '@/components/known/practice/ManageRow'
import { DayBlob, DayBlobDefs } from '@/components/known/practice/DayBlob'
import { WordBlob } from '@/components/known/practice/WordBlob'
import { useLabFrame } from '../labFrame'
import { ACTIVITY, MONTH, DAYS, PERSON, between } from '../scenario'
import { BLANK, LIMITS, OWN_COLOUR, OWN_DAYS, STARTERS, canAdd, problems, wordOf, type OwnTraitDraft, type OwnViewId } from './ownTrait'

const ink = color.ink, soft = color.body, line = '#E5E1D5'
const CONNECTED = STARTERS[2].draft
const YOURS = "This one is yours. It isn't part of your assessment."
const nDays = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

// ── Pieces ────────────────────────────────────────────────────────────────────

function Screen({ children, title, range }: { children: ReactNode; title: string; range?: string }) {
  return (
    <main style={{ minHeight: '100vh', background: color.bg, padding: '20px 16px 64px' }}>
      <DayBlobDefs />
      <div style={{ maxWidth: 560, margin: '0 auto' }}>
        <p style={{ ...type.meta, margin: '0 0 16px', color: '#B4532A' }}>[LAB COPY] Every line on this screen is a draft.</p>
        {range && <p style={{ ...type.meta, margin: 0 }}>{range}</p>}
        <h1 style={{ ...type.display2, color: ink, margin: '2px 0 0' }}>{title}</h1>
        {children}
      </div>
    </main>
  )
}
const Body = ({ children, quiet, top = 10 }: { children: ReactNode; quiet?: boolean; top?: number }) => <p style={{ ...type.body, color: quiet ? soft : ink, margin: `${top}px 0 0` }}>{children}</p>
const Meta = ({ children, top = 10 }: { children: ReactNode; top?: number }) => <p style={{ ...type.meta, margin: `${top}px 0 0` }}>{children}</p>
const QuietLink = ({ children, onClick, href }: { children: ReactNode; onClick?: () => void; href?: string }) => {
  const s = { ...type.ui, color: ink, background: 'none', border: 0, padding: 0, minHeight: 44, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer', display: 'inline-flex', alignItems: 'center' } as const
  return href ? <a href={href} style={s}>{children}</a> : <button type="button" onClick={onClick} style={s}>{children}</button>
}
const Primary = ({ children, disabled, onClick }: { children: ReactNode; disabled?: boolean; onClick?: () => void }) => (
  <button type="button" disabled={disabled} onClick={onClick} style={{ ...type.ui, width: '100%', padding: 15, borderRadius: 10, border: 0, background: ink, color: color.bg, opacity: disabled ? 0.5 : 1, cursor: disabled ? 'default' : 'pointer' }}>{children}</button>
)
const view = (s: OwnViewId) => `/report/lab/loop/own/view?s=${s}`

/** Stacked check-in rows for your own words (the stacked option A look). */
function OwnRows({ d, selected, onSelect }: { d: OwnTraitDraft; selected: number | null; onSelect?: (i: number) => void }) {
  return (
    <div role="group" aria-label={d.question || 'Your question'} style={{ display: 'grid', gap: 8 }}>
      {d.answers.map((a, i) => {
        const on = selected === i
        return (
          <button key={i} type="button" aria-pressed={on} onClick={() => onSelect?.(i)} className="day-ui-fade"
            style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', textAlign: 'left', padding: '10px 16px 10px 8px', minHeight: 68, borderRadius: 16, border: `1.5px solid ${on ? ink : line}`, background: on ? '#FFFFFF' : 'transparent', cursor: onSelect ? 'pointer' : 'default' }}>
            <DayBlob key={`${i}-${on}`} seed={`own-${i}`} colour={OWN_COLOUR} size={48} state={on ? 'filled' : 'faint'} animate={on} settle={on} />
            <span>
              <span style={{ ...type.traitWord, fontSize: 22, color: a.word ? ink : '#B9B5AB', display: 'block' }}>{a.word || `Answer ${i + 1}`}</span>
              {a.sentence && <span style={{ ...type.body, color: soft }}>{a.sentence}</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}

// ── Entry points ──────────────────────────────────────────────────────────────

const ASSESSMENT = 'From your assessment'

function Manage({ open = false, full = false, own = false }: { open?: boolean; full?: boolean; own?: boolean }) {
  const [adding, setAdding] = useState(open)
  const [confirm, setConfirm] = useState(false)
  const [deleted, setDeleted] = useState(false)
  const rows = full ? [...PERSON, { ...ACTIVITY, facet: 'Assertiveness', name: 'Take-charge' }] : PERSON
  const active = rows.length + (own && !deleted ? 1 : 0)
  return (
    <Screen title="Your practice">
      <Meta top={4}>{active} of {ACTIVE_FACET_CAP} traits. Your own count toward the {ACTIVE_FACET_CAP}.</Meta>
      <div style={{ display: 'grid', gap: 8, marginTop: 20 }}>
        {rows.map((t) => <ManageRow key={t.facet} label={t.name} sourceLabel={ASSESSMENT} directional={false} active onToggle={() => {}} />)}
        {own && !deleted && (
          <div>
            <ManageRow label={CONNECTED.name} sourceLabel={YOURS} directional={false} active onToggle={() => {}} />
            {confirm ? (
              <div style={{ padding: '12px 4px 0' }}>
                <Body top={0}>Delete {CONNECTED.name} and its {OWN_DAYS.length} check-ins? This can&apos;t be undone.</Body>
                <div style={{ display: 'flex', gap: 16 }}><QuietLink onClick={() => setDeleted(true)}>Delete it</QuietLink><QuietLink onClick={() => setConfirm(false)}>Keep it</QuietLink></div>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 16, padding: '0 4px' }}><QuietLink href={view('create-starter')}>Edit</QuietLink><QuietLink onClick={() => setConfirm(true)}>Delete</QuietLink></div>
            )}
          </div>
        )}
        {deleted && <Meta top={4}>{CONNECTED.name} and its check-ins are deleted.</Meta>}
      </div>
      {!own && (
        <div style={{ marginTop: 24 }}>
          {!canAdd(active) ? (
            <Meta>You&apos;re tracking {ACTIVE_FACET_CAP} traits. Pause one to add your own.</Meta>
          ) : !adding ? (
            <QuietLink onClick={() => setAdding(true)}>Add your own</QuietLink>
          ) : (
            <div>
              <h2 style={{ ...type.display3, color: ink, margin: 0 }}>Add your own</h2>
              <Body quiet>Something that matters to you, in your own words. Start from one of these or from nothing.</Body>
              <div style={{ display: 'grid', gap: 8, marginTop: 14 }}>
                {STARTERS.map((s) => (
                  <a key={s.id} href={`${view('create-starter')}&starter=${s.id}`} style={{ display: 'block', padding: '14px 16px', borderRadius: 14, border: `1px solid ${line}`, textDecoration: 'none' }}>
                    <span style={{ ...type.traitWord, fontSize: 22, color: ink, display: 'block' }}>{s.draft.name}</span>
                    <span style={{ ...type.body, color: soft }}>{s.draft.question}</span>
                  </a>
                ))}
                <QuietLink href={view('create')}>Start from nothing</QuietLink>
              </div>
            </div>
          )}
        </div>
      )}
    </Screen>
  )
}

function FindingEntry() {
  const days = between(ACTIVITY.days, MONTH, DAYS)
  const f = headline(detectFindings(days)).headline!
  const [open, setOpen] = useState(false)
  return (
    <Screen title="Your month" range="Oct 5 – Nov 1">
      <h2 style={{ ...type.traitWord, color: ink, margin: '28px 0 0' }}>{ACTIVITY.name}</h2>
      <p style={{ ...type.display4, color: ink, margin: '12px 0 0' }}>{findingSentence(ACTIVITY.facet, f)}</p>
      <div style={{ marginTop: 16 }}>
        <QuietLink onClick={() => setOpen(!open)}>Track something else on these days</QuietLink>
        {open && (
          <div style={{ marginTop: 4 }}>
            <Body quiet top={0}>Add a trait of your own and check in on it each day. Your month review can then compare it on {TAG_WORD.people} days and other days.</Body>
            <div style={{ marginTop: 12 }}><QuietLink href={`${view('create')}&from=people`}>Add your own</QuietLink></div>
          </div>
        )}
      </div>
    </Screen>
  )
}

// ── Creation ──────────────────────────────────────────────────────────────────

function Field({ label, hint, value, max, onChange, id }: { label: string; hint?: string; value: string; max: number; onChange: (v: string) => void; id: string }) {
  const over = value.trim().length > max
  return (
    <div style={{ marginTop: 14 }}>
      <label htmlFor={id} style={{ ...type.ui, color: ink, display: 'block' }}>{label}</label>
      {hint && <Meta top={0}>{hint}</Meta>}
      <input id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={over || undefined}
        style={{ ...type.body, width: '100%', boxSizing: 'border-box', marginTop: 6, padding: '10px 12px', borderRadius: 10, border: `1px solid ${over ? '#B4532A' : '#DAD3C3'}`, background: '#FFFFFF', color: ink }} />
      <p aria-live="polite" style={{ ...type.meta, margin: '2px 0 0', textAlign: 'right', ...(over ? { color: '#B4532A' } : {}) }}>{value.trim().length} of {max}</p>
    </div>
  )
}

function Create({ start, from, showErrors = false }: { start: OwnTraitDraft; from?: string | null; showErrors?: boolean }) {
  const [d, setD] = useState<OwnTraitDraft>(start)
  const [tried, setTried] = useState(showErrors)
  const [done, setDone] = useState(false)
  const [preview, setPreview] = useState<number | null>(null)
  const errs = problems(d)
  const setAnswer = (i: number, k: 'word' | 'sentence', v: string) => setD({ ...d, answers: d.answers.map((a, j) => (j === i ? { ...a, [k]: v } : a)) as OwnTraitDraft['answers'] })
  if (done) {
    return (
      <Screen title="Added">
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 20 }}><WordBlob seed="own-name" colour={OWN_COLOUR} word={d.name} size={170} animate settle /></div>
        <Body>{d.name} is in your daily check-in from tomorrow.</Body>
        <Meta>{YOURS}</Meta>
      </Screen>
    )
  }
  return (
    <Screen title="Add your own">
      {from && <Meta top={4}>From your {TAG_WORD.people} days finding</Meta>}
      <Body quiet>Track something that matters to you, in your own words. It works like your other traits: one question a day and three answers. It isn&apos;t part of your assessment, so there is no report word to compare it with.</Body>
      <Meta>You have {PERSON.length} of {ACTIVE_FACET_CAP} traits. This would be your {PERSON.length + 1 === 4 ? '4th' : `${PERSON.length + 1}th`}.</Meta>
      <Field id="name" label="Name" hint="One or two words. It goes inside its blob." value={d.name} max={LIMITS.name} onChange={(v) => setD({ ...d, name: v })} />
      <Field id="question" label="Your daily question" value={d.question} max={LIMITS.question} onChange={(v) => setD({ ...d, question: v })} />
      <p style={{ ...type.ui, color: ink, margin: '18px 0 0' }}>Three answers</p>
      <Meta top={0}>Put them in order, from one end to the other. Each gets a word and, if you like, a short line.</Meta>
      {d.answers.map((a, i) => (
        <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 0, marginTop: 4, paddingLeft: 12, borderLeft: `2px solid ${line}` }}>
          <Field id={`w${i}`} label={`Answer ${i + 1}`} value={a.word} max={LIMITS.word} onChange={(v) => setAnswer(i, 'word', v)} />
          <Field id={`s${i}`} label="A short line (optional)" value={a.sentence} max={LIMITS.sentence} onChange={(v) => setAnswer(i, 'sentence', v)} />
        </div>
      ))}
      <p style={{ ...type.ui, color: ink, margin: '24px 0 4px' }}>How it will look in your check-in</p>
      <div style={{ padding: 14, borderRadius: 16, border: `1px dashed ${line}` }}>
        <p style={{ ...type.body, color: soft, margin: '0 0 10px' }}>{d.question || 'Your question'}</p>
        <OwnRows d={d} selected={preview} onSelect={setPreview} />
      </div>
      {tried && errs.length > 0 && (
        <ul role="alert" style={{ margin: '14px 0 0', paddingLeft: 18 }}>{errs.map((e) => <li key={e} style={{ ...type.body, color: '#8a5a3d' }}>{e}</li>)}</ul>
      )}
      <div style={{ marginTop: 18 }}><Primary onClick={() => (errs.length ? setTried(true) : setDone(true))}>Add it</Primary></div>
      <Meta>Only you can see it. Its name, question and answers are never sent to an AI model. Deleting it deletes its check-ins.</Meta>
    </Screen>
  )
}

// ── How it looks ──────────────────────────────────────────────────────────────

function CheckIn() {
  const [sel, setSel] = useState<number | null>(null)
  return (
    <main className="min-h-screen bg-cream flex flex-col items-center">
      <DayBlobDefs />
      <div className="w-full max-w-md flex flex-col" style={{ padding: '40px 28px 40px 28px' }}>
        <p style={{ ...type.meta, margin: 0, color: '#B4532A' }}>[LAB COPY] Your own trait in the check-in (stacked option A rows).</p>
        <span className="font-sans text-meta text-muted" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>← Back</span>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '10px 0 10px' }}>
          <p className="font-sans text-meta text-muted" style={{ margin: 0 }}>Today&apos;s check-in · 4 of 4</p>
          <div aria-hidden="true" style={{ display: 'flex', gap: 6 }}>{[0, 1, 2, 3].map((n) => <span key={n} style={{ width: 8, height: 8, borderRadius: '50%', background: n === 3 ? '#262420' : '#8C8A83' }} />)}</div>
        </div>
        <h1 className="sr-only">{CONNECTED.name}</h1>
        <div aria-hidden="true" style={{ display: 'flex', justifyContent: 'center' }}><WordBlob seed="own-name" colour={OWN_COLOUR} word={CONNECTED.name} size={190} /></div>
        <p style={{ ...type.meta, margin: '4px 0 0', textAlign: 'center' }}>{YOURS}</p>
        <p className="font-sans text-body text-charcoal-soft" style={{ margin: '18px 0 12px' }}>{CONNECTED.question}</p>
        <OwnRows d={CONNECTED} selected={sel} onSelect={setSel} />
        <button type="button" className="font-sans text-ui text-muted" style={{ marginTop: 6, minHeight: 44, background: 'none', border: 0, padding: 0, textDecoration: 'underline', cursor: 'pointer', alignSelf: 'flex-start' }}>Add a note</button>
        <button type="button" disabled={sel === null} className="font-sans font-medium" style={{ ...type.ui, marginTop: 20, padding: 15, borderRadius: 10, border: 0, background: '#262420', color: '#F7F4ED', opacity: sel === null ? 0.5 : 1 }}>Finish</button>
      </div>
    </main>
  )
}

/** The words for your own trait's sentences (the same templates as reviewLoop.ts, with your words). */
const ownRangeSentence = (ds: CheckDay[], period: string) => {
  const c = counts(ds)
  const r = [...ORDER].sort((a, b) => c[b] - c[a]).filter((p) => c[p] > 0)
  if (r.length === 1) return `Every check-in ${period} was ${wordOf(CONNECTED, r[0])}.`
  return `You weren't one thing ${period}: ${r.map((p, i) => `${wordOf(CONNECTED, p)} on ${i === 0 ? nDays(c[p]) : c[p]}`).join(', ')}.`
}

function OwnRange({ ds }: { ds: CheckDay[] }) {
  const c = counts(ds)
  const max = Math.max(...ORDER.map((p) => c[p]))
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>
      {ORDER.filter((p) => c[p] > 0).map((p, i) => (
        <WordBlob key={p} seed={`own-${p}`} colour={OWN_COLOUR} word={wordOf(CONNECTED, p)} size={Math.max(76, Math.round(150 * Math.sqrt(c[p] / max)))} box={150} index={i} animate caption={nDays(c[p])} />
      ))}
    </div>
  )
}

function ReviewWeek() {
  const ds = OWN_DAYS.slice(21)
  return (
    <Screen title="Your week" range="Oct 26 – Nov 1">
      <h2 style={{ ...type.traitWord, color: ink, margin: '28px 0 0' }}>{CONNECTED.name}</h2>
      <Meta top={2}>{YOURS}</Meta>
      <OwnRange ds={ds} />
      <p style={{ ...type.display4, color: ink, margin: '20px 0 0' }}>{ownRangeSentence(ds, 'this week')}</p>
    </Screen>
  )
}

function ReviewMonth() {
  const f: Finding | null = headline(detectFindings(OWN_DAYS)).headline
  const [tryOpen, setTryOpen] = useState(false)
  const group = (g: Finding['a']) => (g === 'others' ? 'other days' : `${TAG_WORD[g]} days`)
  // The same template as findingSentence in reviewLoop.ts, with your own word.
  const sentence = f && `On ${group(f.a)} you answered ${wordOf(CONNECTED, f.answer)} on ${f.aCount} of ${f.aTotal} days. On ${group(f.b)}, on ${f.bCount} of ${f.bTotal}.`
  return (
    <Screen title="Your month" range="Oct 5 – Nov 1">
      <h2 style={{ ...type.traitWord, color: ink, margin: '28px 0 0' }}>{CONNECTED.name}</h2>
      <Meta top={2}>{YOURS}</Meta>
      {f ? (
        <>
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', gap: 16, marginTop: 16 }}>
            {[{ n: f.aCount, t: f.aTotal, name: f.a === 'others' ? 'Other days' : `${TAG_WORD[f.a]} days` }, { n: f.bCount, t: f.bTotal, name: f.b === 'others' ? 'Other days' : `${TAG_WORD[f.b]} days` }].map((g, i) => (
              <WordBlob key={i} seed={`own-ctx-${i}`} colour={OWN_COLOUR} word={wordOf(CONNECTED, f.answer)} size={Math.max(76, Math.round(160 * Math.sqrt(g.n / g.t)))} box={160} state={g.n > g.t / 2 ? 'filled' : 'faint'} index={i} animate caption={<>{g.name}<br />{g.n} of {g.t}</>} />
            ))}
          </div>
          <p style={{ ...type.display4, color: ink, margin: '20px 0 0' }}>{sentence}</p>
        </>
      ) : <p style={{ ...type.display4, color: ink, margin: '20px 0 0' }}>{ownRangeSentence(OWN_DAYS, 'this month')}</p>}
      <div style={{ marginTop: 16 }}>
        <QuietLink onClick={() => setTryOpen(!tryOpen)}>Want to try something small?</QuietLink>
        {tryOpen && (
          <div style={{ display: 'grid', gap: 6, marginTop: 4 }}>
            <Meta top={0}>For one week. Your own trait has no ready-made ideas, so write your own.</Meta>
            <label style={{ ...type.meta }}>If<input placeholder="I have a free evening" style={{ ...type.body, width: '100%', boxSizing: 'border-box', padding: 10, borderRadius: 10, border: '1px solid #DAD3C3', background: '#FFFFFF' }} /></label>
            <label style={{ ...type.meta }}>then I will<input placeholder="call my sister" style={{ ...type.body, width: '100%', boxSizing: 'border-box', padding: 10, borderRadius: 10, border: '1px solid #DAD3C3', background: '#FFFFFF' }} /></label>
          </div>
        )}
      </div>
    </Screen>
  )
}

export default function OwnTraitLab({ s, starter, from, t, id }: { s: OwnViewId; starter: string | null; from: string | null; t: number | null; id: string | null }) {
  useLabFrame(t, id)
  const start = STARTERS.find((x) => x.id === starter)?.draft ?? CONNECTED
  switch (s) {
    case 'manage': return <Manage />
    case 'manage-add': return <Manage open />
    case 'manage-full': return <Manage full />
    case 'manage-own': return <Manage own />
    case 'finding-entry': return <FindingEntry />
    case 'create': return <Create start={BLANK} from={from} />
    case 'create-starter': return <Create start={start} />
    case 'create-errors': return <Create start={{ name: 'How connected I felt with people', question: '', answers: [{ word: 'Apart', sentence: '' }, { word: 'Apart', sentence: '' }, { word: '', sentence: '' }] }} showErrors />
    case 'checkin': return <CheckIn />
    case 'review-week': return <ReviewWeek />
    case 'review-month': return <ReviewMonth />
  }
}
