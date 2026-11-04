'use client'

// Report lab: the review as insight (owner feedback 2026-11-03, second
// round). Your practice says what is ready before you open anything; the
// review opens on every trait you track (one line each), then one review
// per trait: where you were next to your report, the days at the ends with
// your notes, what tends to bring an answer out, and (a month) a Try card
// that adds a daily yes/no to that trait's check-in, and a clear Keep or
// Pause. Sentences: lib/known/reviewInsight.ts. All copy is [LAB COPY]. Lab only.

import { useState, type ReactNode } from 'react'
import { type, color } from '@/lib/design/type'
import { CLUSTER_COLOURS, distinctColours, type HSL } from '@/lib/known/blobColour'
import { domainOf } from '@/lib/known/traitOrder'
import { getCheckInPrompt } from '@/lib/known/checkInOptions'
import { practicePurposeCopy } from '@/lib/known/practicePurpose'
import { detectFindings, headline, type CheckDay, type Finding } from '@/lib/known/findings'
import { counts, mostCommon, type Position } from '@/lib/known/reviewRules'
import { experimentsAllowed, optionsFor } from '@/lib/known/experimentLibrary'
import { PAIR_OF, backedUpLine, daysWithoutWhy, endDaysLine, endsToTell, everyWeekLine, monthMeaningLine, otherSideTop, reasonsLine, summaryLines, takeawayLine, traitCards, weekMeaning, weekMeaningLine, whereLine, whyPrompt, type TraitPeriod } from '@/lib/known/reviewInsight'
import { RESEARCH, researchFor, type ResearchNote } from '@/lib/known/reviewResearch'
import AffirmationCard from '@/components/known/practice/AffirmationCard'
import { BlobCluster } from '@/components/known/report/BlobCluster'
import CheckInTop from '@/components/known/practice/CheckInTop'
import CheckInAnswerRows from '@/components/known/practice/CheckInAnswerRows'
import { DayBlob, DayBlobDefs } from '@/components/known/practice/DayBlob'
import { directionalAccent } from '@/lib/known/practiceTokens'
import { useLabFrame } from '../labFrame'
import { NoticeQuestion, SeeEveryDay, YourRead } from '../LoopViews'
import { ACTIVITY, ANXIOUS, DAYS, LAST_WEEK, MONTH, NOTICED, ORDERLINESS, SELF_DISC, between, type DemoTrait } from '../scenario'

export type InsightViewId = 'practice' | 'week' | 'week-energized' | 'week-steady' | 'month' | 'month-energized' | 'month-steady' | 'month-alert' | 'checkin-exp'

const ink = color.ink, soft = color.body, line = '#E5E1D5'
const ORDER: Position[] = ['low', 'mid', 'high']
const MIN = 3
const view = (s: InsightViewId) => `/report/lab/loop/insight/view?s=${s}`
const TRAITS = [ACTIVITY, SELF_DISC, ORDERLINESS]
const MONTH_TRAITS = [ACTIVITY, SELF_DISC, ANXIOUS]
const weekOf = (t: DemoTrait) => between(t.days, LAST_WEEK, LAST_WEEK + 7)
const monthOf = (t: DemoTrait) => between(t.days, MONTH, DAYS)
const weeksOf = (t: DemoTrait) => [0, 1, 2, 3].map((k) => between(t.days, MONTH + 7 * k, MONTH + 7 * (k + 1)))
// Two traits from one group (Steady and Organized) never share a colour.
const COLOURS = distinctColours([...TRAITS, ANXIOUS].map((t) => ({ facet: t.facet, base: CLUSTER_COLOURS[domainOf(t.facet) ?? 'Neuroticism'] })))
const colourOf = (facet: string): HSL => COLOURS.get(facet) ?? CLUSTER_COLOURS[domainOf(facet) ?? 'Neuroticism']
const tint = ([h, sat]: HSL) => `hsl(${h},${Math.min(sat, 40)}%,95%)`

// ── Pieces ────────────────────────────────────────────────────────────────────

function Page({ children, back }: { children: ReactNode; back?: { href: string; label: string } }) {
  return (
    <main style={{ minHeight: '100vh', background: color.bg, padding: '20px 16px 64px' }}>
      <DayBlobDefs />
      <div style={{ maxWidth: 560, margin: '0 auto' }}>
        <p style={{ ...type.meta, margin: '0 0 8px', color: '#B4532A' }}>[LAB COPY] Every line on this screen is a draft.</p>
        {back && <a href={back.href} style={{ ...type.meta, display: 'inline-flex', alignItems: 'center', minHeight: 44, textDecoration: 'none' }}>← {back.label}</a>}
        {children}
      </div>
    </main>
  )
}
const Lead = ({ children }: { children: ReactNode }) => <p style={{ ...type.display4, color: ink, margin: '20px 0 0' }}>{children}</p>
const Body = ({ children, quiet }: { children: ReactNode; quiet?: boolean }) => <p style={{ ...type.body, color: quiet ? soft : ink, margin: '12px 0 0' }}>{children}</p>
const H2 = ({ children }: { children: ReactNode }) => <h2 style={{ ...type.ui, color: soft, margin: '36px 0 0' }}>{children}</h2>
const Card = ({ children }: { children: ReactNode }) => <section style={{ marginTop: 32, padding: '20px 18px', borderRadius: 16, background: '#FFFFFF', border: `1px solid ${line}` }}>{children}</section>
const Button = ({ children, onClick, primary, href }: { children: ReactNode; onClick?: () => void; primary?: boolean; href?: string }) => {
  const s = { ...type.ui, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 44, padding: '0 18px', borderRadius: 10, border: primary ? 0 : `1px solid ${ink}`, background: primary ? ink : 'transparent', color: primary ? color.bg : ink, cursor: 'pointer', textDecoration: 'none' } as const
  return href ? <a href={href} style={s}>{children}</a> : <button type="button" onClick={onClick} style={s}>{children}</button>
}
const TextLink = ({ children, onClick, expanded }: { children: ReactNode; onClick: () => void; expanded?: boolean }) => (
  <button type="button" aria-expanded={expanded} onClick={onClick} style={{ ...type.ui, color: ink, background: 'none', border: 0, padding: 0, minHeight: 44, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>{children}</button>
)

/**
 * Where you were: the answers exactly as in the check-in, low to high, with
 * the days for each; the most common one is marked like a chosen answer,
 * and the report's answer says so. The same rows people tap every day.
 */
function AnswerRows({ t, ds }: { t: DemoTrait; ds: CheckDay[] }) {
  const c = counts(ds)
  const top = mostCommon(ds)
  const labels = getCheckInPrompt(t.facet).options.map((o) => o.label)
  return (
    <div role="list" aria-label="Your answers" style={{ display: 'grid', gap: 8, marginTop: 20 }}>
      {ORDER.map((p, i) => (
        <div role="listitem" key={p} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 12, border: `1.5px solid ${p === top ? directionalAccent : '#DAD3C3'}`, background: p === top ? '#FBEEE8' : '#FFFFFF' }}>
          <span style={{ flex: 1 }}>
            <span style={{ ...type.body, color: ink, display: 'block' }}>{labels[i]}</span>
            {p === t.report && <span style={{ ...type.meta }}>Your report</span>}
          </span>
          <span style={{ ...type.ui, color: c[p] ? ink : '#B9B5AB', whiteSpace: 'nowrap' }}>{c[p]} {c[p] === 1 ? 'day' : 'days'}</span>
        </div>
      ))}
    </div>
  )
}

// ── Your practice: what is ready ──────────────────────────────────────────────

function Practice() {
  const sum = summaryLines(TRAITS.map((t) => ({ facet: t.facet, name: t.name, report: t.report, days: weekOf(t) })), 'week', 7)
  const earlier = [
    { range: 'Oct 19 – Oct 25', kind: 'Week' }, { range: 'Oct 12 – Oct 18', kind: 'Week' }, { range: 'Oct 5 – Oct 11', kind: 'Week' }, { range: 'Sep 7 – Oct 4', kind: 'Month' },
  ]
  return (
    <Page>
      <h1 style={{ ...type.display2, color: ink, margin: '8px 0 16px' }}>Your practice</h1>
      <AffirmationCard facet={ACTIVITY.facet} word={ACTIVITY.name} direction="high" />
      <section style={{ padding: 18, borderRadius: 14, background: '#FFFFFF', border: `1px solid ${line}` }}>
        <p style={{ ...type.display4, color: ink, margin: 0 }}>Checked in today</p>
        <p style={{ ...type.body, color: soft, margin: '6px 0 0' }}>All 3 traits are done for today.</p>
      </section>

      <p style={{ ...type.meta, margin: '28px 0 10px' }}>Your reviews</p>
      {/* The newest review: its own traits as a small cluster, marked new. */}
      <section style={{ padding: '6px 18px 18px', borderRadius: 16, background: '#FFFFFF', border: `1.5px solid ${ink}`, textAlign: 'center' }}>
        <div aria-hidden="true" style={{ maxWidth: 260, margin: '0 auto' }}>
          <BlobCluster traits={TRAITS.map((t) => ({ facet: t.facet, word: '', strength: 2 }))} hueOf={(t) => colourOf(t.facet)} onSelect={() => {}} overview />
        </div>
        <p style={{ ...type.ui, color: color.accent, margin: '0' }}>New</p>
        <p style={{ ...type.display3, color: ink, margin: '2px 0 0' }}>Your week and month are ready</p>
        <p style={{ ...type.body, color: soft, margin: '8px auto 0', maxWidth: 360 }}>{sum.lead}</p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 16 }}>
          <Button primary href={view('week')}>Open your week</Button>
          <Button href={view('month')}>Open your month</Button>
        </div>
      </section>
      <p style={{ ...type.meta, margin: '24px 0 4px' }}>Earlier</p>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {earlier.map((e) => (
          <li key={e.range}>
            <a href={view(e.kind === 'Week' ? 'week' : 'month')} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 48, borderTop: `1px solid ${line}`, textDecoration: 'none' }}>
              <span style={{ ...type.body, color: ink, flex: 1 }}>{e.range}</span>
              <span style={{ ...type.meta }}>{e.kind}</span>
              <span aria-hidden="true" style={{ ...type.ui, color: soft }}>›</span>
            </a>
          </li>
        ))}
      </ul>
    </Page>
  )
}

// ── The review: a cluster like the report's ───────────────────────────────────

/**
 * Like the report: every trait you track as a blob. Nothing selected: equal
 * blobs and the summary across all of them. Tap a blob: it moves to the
 * centre and its own results show underneath; Back returns to the summary.
 * A trait without enough check-ins stays in the cluster, faint, and says why.
 */
function ClusterReview({ period, start }: { period: 'week' | 'month'; start: string | null }) {
  const traits = period === 'week' ? TRAITS : MONTH_TRAITS
  const daysOf = (t: DemoTrait) => (period === 'week' ? weekOf(t) : monthOf(t))
  const [selected, setSelected] = useState<string | null>(start)
  const [order, setOrder] = useState(() => { const all = traits.map((t) => t.facet); return start ? [start, ...all.filter((f) => f !== start)] : all })
  const select = (facet: string) => { setSelected(facet); setOrder((o) => [facet, ...o.filter((f) => f !== facet)]) }
  const back = () => setSelected(null)
  const items = order.map((f) => traits.find((t) => t.facet === f)!).map((t) => ({ facet: t.facet, word: t.name, strength: 2, ready: daysOf(t).length >= MIN }))
  const periods: TraitPeriod[] = traits.map((t) => ({ facet: t.facet, name: t.name, report: t.report, days: daysOf(t), finding: period === 'month' ? headline(detectFindings(daysOf(t))).headline : null }))
  const sum = summaryLines(periods, period, period === 'week' ? 7 : 28)
  const chosen = selected ? traits.find((t) => t.facet === selected)! : null
  const reasons = reasonsLine(traits.flatMap((t) => daysOf(t)))
  const askFirst = traits.find((t) => daysOf(t).length >= MIN && daysWithoutWhy(daysOf(t)).length > 0) ?? null
  return (
    <Page back={{ href: view('practice'), label: 'Your practice' }}>
      <div style={{ textAlign: 'center' }}>
        <p style={{ ...type.meta, margin: '8px 0 0' }}>{period === 'week' ? 'Oct 26 – Nov 1' : 'Oct 5 – Nov 1'}</p>
        <h1 style={{ ...type.display2, color: ink, margin: '2px 0 0' }}>{period === 'week' ? 'Your week in short' : 'Your month in short'}</h1>
        <div style={{ height: 52, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {chosen && <button type="button" onClick={back} style={PILL}>← Back to the summary</button>}
        </div>
        <div style={{ maxWidth: 520, margin: '0 auto' }}>
          <BlobCluster traits={items} hueOf={(t) => colourOf(t.facet)} onSelect={select} overview={!chosen} opacityOf={(t) => (t.ready ? 1 : 0.35)} satellites="breathe" labelsInside readability="light" />
        </div>
      </div>
      {chosen ? (
        chosen && daysOf(chosen).length < MIN ? (
          <div style={{ textAlign: 'center', marginTop: 20 }}>
            <h2 style={{ ...type.traitWord, color: ink, margin: 0 }}>{chosen.name}</h2>
            <Body quiet>{daysOf(chosen).length} check-ins {period === 'week' ? 'this week' : 'this month'}. A review needs {MIN}. It will be in next {period}&apos;s review.</Body>
          </div>
        ) : period === 'week' ? <WeekTrait key={chosen.facet} t={chosen} /> : <MonthTrait key={chosen.facet} t={chosen} />
      ) : (
        <div style={{ marginTop: 12 }}>
          <p style={{ ...type.display4, color: ink, margin: '0 auto', maxWidth: 460, textAlign: 'center' }}>{sum.lead}</p>
          <p style={{ ...type.meta, margin: '8px 0 0', textAlign: 'center' }}>{sum.lines[0]}</p>
          <div style={{ display: 'grid', gap: 10, marginTop: 20 }}>
            {traitCards(periods, period).map((c) => (
              <button key={c.facet} type="button" onClick={() => select(c.facet)}
                style={{ display: 'flex', alignItems: 'flex-start', gap: 12, width: '100%', textAlign: 'left', padding: '14px 16px', borderRadius: 16, border: 0, background: c.ready ? tint(colourOf(c.facet)) : 'transparent', outline: c.ready ? 'none' : `1px solid ${line}`, cursor: 'pointer' }}>
                <DayBlob seed={`card-${c.facet}`} colour={colourOf(c.facet)} size={34} state={c.ready ? 'filled' : 'faint'} />
                <span style={{ flex: 1 }}>
                  <span style={{ ...type.traitWord, fontSize: 22, color: ink, display: 'block' }}>{c.name}</span>
                  <span style={{ ...type.body, color: c.ready ? ink : soft, display: 'block', marginTop: 2 }}>{c.text}</span>
                </span>
                {c.ready && <span aria-hidden="true" style={{ ...type.ui, color: soft, alignSelf: 'center' }}>›</span>}
              </button>
            ))}
          </div>
          {reasons && (
            <div style={{ marginTop: 16, padding: '14px 16px', borderRadius: 16, border: `1px dashed ${line}` }}>
              <p style={{ ...type.body, color: ink, margin: 0 }}>{reasons}</p>
              {askFirst && <button type="button" onClick={() => select(askFirst.facet)} style={{ ...PILL, marginTop: 10 }}>Add a few reasons</button>}
            </div>
          )}
        </div>
      )}
    </Page>
  )
}

const PILL = { ...type.ui, minHeight: 44, padding: '0 16px', borderRadius: 999, border: `1px solid ${line}`, background: '#FFFFFF', color: ink, cursor: 'pointer' } as const

// ── One trait ─────────────────────────────────────────────────────────────────

/** The end days without a note: ask what made them so, right here. */
function WhyPrompts({ t, ds }: { t: DemoTrait; ds: CheckDay[] }) {
  const days = daysWithoutWhy(ds)
  const [saved, setSaved] = useState<Record<string, string>>({})
  const [text, setText] = useState<Record<string, string>>({})
  if (!days.length) return null
  return (
    <div style={{ display: 'grid', gap: 12, marginTop: 20 }}>
      {days.map((d) => (
        <div key={d.date} style={{ padding: '14px 16px', borderRadius: 14, background: tint(colourOf(t.facet)) }}>
          {saved[d.date] ? (
            <p style={{ ...type.body, color: soft, margin: 0 }}>Saved as that day&apos;s note. Your next review can use it.</p>
          ) : (
            <>
              <label htmlFor={`why-${d.date}`} style={{ ...type.body, color: ink, display: 'block' }}>{whyPrompt(t.facet, d)}</label>
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <input id={`why-${d.date}`} value={text[d.date] ?? ''} maxLength={140} onChange={(e) => setText({ ...text, [d.date]: e.target.value })} placeholder="A few words is enough"
                  style={{ ...type.body, flex: 1, minWidth: 0, padding: '10px 12px', borderRadius: 10, border: '1px solid #DAD3C3', background: '#FFFFFF', color: ink }} />
                <button type="button" onClick={() => (text[d.date] ?? '').trim() && setSaved({ ...saved, [d.date]: text[d.date] })} style={{ ...PILL, borderRadius: 10 }}>Add</button>
              </div>
            </>
          )}
        </div>
      ))}
    </div>
  )
}

/** A research note with its source; marked as a draft until the owner checks it. */
const Research = ({ n }: { n: ResearchNote }) => (
  <div style={{ marginTop: 16, padding: '16px 18px', borderRadius: 14, background: '#FFFFFF', border: `1px solid ${line}` }}>
    <p style={{ ...type.meta, margin: 0 }}>What research finds</p>
    <p style={{ ...type.body, color: ink, margin: '4px 0 0' }}>{n.text}</p>
    <p style={{ ...type.meta, margin: '6px 0 0' }}>{n.source}{!n.verified && ' · draft, source to check'}</p>
  </div>
)

/** What to take from it: the pattern tied back to the report word, then what research finds. */
function TakeAway({ t, ds, period, f }: { t: DemoTrait; ds: CheckDay[]; period: 'week' | 'month'; f?: Finding | null }) {
  const m = period === 'week' ? weekMeaning(ds) : f ? { a: f.a, p: f.answer } : null
  const b = m ? (period === 'week' ? PAIR_OF[m.a as keyof typeof PAIR_OF] : f!.b) : null
  const top = mostCommon(ds)
  const line1 = m && b
    ? takeawayLine(t.facet, t.name, t.report, m.a, b, m.p, otherSideTop(ds, m.a, b), period)
    : top && top !== t.report
      ? `A ${period} away from your report is common. It doesn't change what your report found; it shows how ${t.name} plays out from day to day.`
      : `This ${period} fits what your report found about ${t.name}.`
  return (
    <>
      <H2>What to take from it</H2>
      <Lead>{line1}</Lead>
      <Research n={researchFor(t.facet, m ? m.a : null)} />
    </>
  )
}


function WeekTrait({ t }: { t: DemoTrait }) {
  const ds = weekOf(t)
  const meaning = weekMeaningLine(t.facet, ds)
  return (
    <>
      <h2 style={{ ...type.traitWord, color: ink, margin: '20px 0 0', textAlign: 'center' }}>{t.name}</h2>
      <H2>Where you were</H2>
      <AnswerRows t={t} ds={ds} />
      <Lead>{whereLine(t.facet, ds, t.report)}</Lead>
      <H2>What went with it</H2>
      {endsToTell(ds).map((p) => <Body key={p}>{endDaysLine(t.facet, ds, p)}</Body>)}
      {meaning && <Lead>{meaning}</Lead>}
      <WhyPrompts t={t} ds={ds} />
      <TakeAway t={t} ds={ds} period="week" />
      <div style={{ marginTop: 12 }}><NoticeQuestion /></div>
    </>
  )
}

/** Try this for a week: one approved option first, others as alternatives; adding puts a daily yes/no in this trait's check-in. */
function TryCard({ t, f }: { t: DemoTrait; f: Finding | null }) {
  const opts = f && f.a !== 'others' ? optionsFor(t.facet, f.answer, f.a, { includeDrafts: true }) : optionsFor(t.facet, 'mid', 'other', { includeDrafts: true }).filter((o) => o.tag === 'any')
  const [pick, setPick] = useState(opts[0]?.id ?? 'own')
  const [own, setOwn] = useState({ if: '', then: '' })
  const [added, setAdded] = useState(false)
  if (!experimentsAllowed(t.facet)) return null
  const chosen = opts.find((o) => o.id === pick)
  const text = chosen ? `${chosen.if} ${chosen.then}` : own.if && own.then ? `If ${own.if}, then I will ${own.then}.` : ''
  const input = { ...type.body, width: '100%', boxSizing: 'border-box', padding: 10, borderRadius: 10, border: '1px solid #DAD3C3', background: '#FFFFFF', color: ink } as const
  return (
    <Card>
      <h2 style={{ ...type.display4, color: ink, margin: 0 }}>Try something for a week</h2>
      {added ? (
        <>
          <Body>{text}</Body>
          <Body quiet>Added. From tomorrow until Nov 9, your {t.name} check-in asks: Did you do it today? Your next review shows how those days went.</Body>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
            <Button href={view('checkin-exp')}>See it in your check-in</Button>
            <Button onClick={() => setAdded(false)}>Remove</Button>
          </div>
        </>
      ) : (
        <>
          <Body quiet>Pick one. Each {t.name} check-in will ask if you did it, so the next review can compare.</Body>
          <div role="radiogroup" aria-label="Pick one" style={{ display: 'grid', gap: 8, marginTop: 14 }}>
            {[...opts.map((o) => ({ id: o.id, label: `${o.if} ${o.then}`, draft: o.status === 'draft' })), { id: 'own', label: 'Write your own', draft: false }].map((o) => (
              <button key={o.id} type="button" role="radio" aria-checked={pick === o.id} onClick={() => setPick(o.id)}
                style={{ textAlign: 'left', padding: '12px 14px', borderRadius: 12, border: `1.5px solid ${pick === o.id ? directionalAccent : '#DAD3C3'}`, background: pick === o.id ? '#FBEEE8' : '#FFFFFF', cursor: 'pointer', ...type.body, color: ink }}>
                {o.label}{o.draft && <span style={{ ...type.meta, display: 'block' }}>Draft, not approved yet</span>}
              </button>
            ))}
          </div>
          {pick === 'own' && (
            <div style={{ display: 'grid', gap: 6, marginTop: 10 }}>
              <label style={{ ...type.meta }}>If<input value={own.if} maxLength={80} onChange={(e) => setOwn({ ...own, if: e.target.value })} placeholder="I have a free hour" style={input} /></label>
              <label style={{ ...type.meta }}>then I will<input value={own.then} maxLength={80} onChange={(e) => setOwn({ ...own, then: e.target.value })} placeholder="call someone" style={input} /></label>
            </div>
          )}
          <div style={{ marginTop: 16 }}><Button primary onClick={() => text && setAdded(true)}>Add to my check-in</Button></div>
          <p style={{ ...type.meta, margin: '12px 0 0' }}>{RESEARCH['if-then'].text} {RESEARCH['if-then'].source}, draft, source to check.</p>
        </>
      )}
    </Card>
  )
}

/** Keep or pause, and how to undo it. */
function KeepCard({ t }: { t: DemoTrait }) {
  const [paused, setPaused] = useState(false)
  return (
    <Card>
      <h2 style={{ ...type.display4, color: ink, margin: 0 }}>{paused ? `${t.name} is paused` : `Keep ${t.name} in your check-in?`}</h2>
      {paused ? (
        <>
          <Body quiet>From tomorrow it leaves your daily check-in. Your check-ins and notes stay. To bring it back, switch it on in Your practice.</Body>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
            <Button primary href={view('practice')}>Go to Your practice</Button>
            <Button onClick={() => setPaused(false)}>Undo</Button>
          </div>
        </>
      ) : (
        <>
          <Body quiet>Keep going for another month, or pause it to make room for something else.</Body>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
            <Button primary href={view('month')}>Keep tracking</Button>
            <Button onClick={() => setPaused(true)}>Pause</Button>
          </div>
        </>
      )}
    </Card>
  )
}

function MonthTrait({ t }: { t: DemoTrait }) {
  const ds = monthOf(t)
  const f = headline(detectFindings(ds)).headline
  const every = everyWeekLine(weeksOf(t), t.report)
  const backed = f ? backedUpLine(f, t.facet === ACTIVITY.facet ? NOTICED : []) : null
  return (
    <>
      <h2 style={{ ...type.traitWord, color: ink, margin: '20px 0 0', textAlign: 'center' }}>{t.name}</h2>
      <H2>Where you were</H2>
      <AnswerRows t={t} ds={ds} />
      <Lead>{whereLine(t.facet, ds, t.report, 'month')}{every ? ` ${every}` : ''}</Lead>
      {f && (
        <>
          <H2>What brings it out</H2>
          <Lead>{monthMeaningLine(t.facet, f)}</Lead>
          {backed && <Body>{backed}</Body>}
          <SeeEveryDay t={t} f={f} ds={ds} />
        </>
      )}
      <TakeAway t={t} ds={ds} period="month" f={f} />
      {f && <YourRead />}
      <TryCard t={t} f={f} />
      <KeepCard t={t} />
    </>
  )
}

// ── The check-in with an experiment running ───────────────────────────────────

function CheckInExperiment() {
  const [answer, setAnswer] = useState<string | null>('mid')
  const [did, setDid] = useState<'yes' | 'no' | null>(null)
  const [stopped, setStopped] = useState(false)
  const prompt = getCheckInPrompt(ACTIVITY.facet)
  return (
    <main className="min-h-screen bg-cream flex flex-col items-center">
      <DayBlobDefs />
      <div className="w-full max-w-md flex flex-col" style={{ padding: '40px 28px 40px 28px' }}>
        <p style={{ ...type.meta, margin: 0, color: '#B4532A' }}>[LAB COPY] The check-in while an experiment runs.</p>
        <CheckInTop back={{ href: view('month-energized') }} step={1} total={3} facet={ACTIVITY.facet} name={ACTIVITY.name} colour={colourOf(ACTIVITY.facet)} question={prompt.question} purpose={practicePurposeCopy(false)} />
        <CheckInAnswerRows options={prompt.options} selected={answer} onSelect={setAnswer} />
        {!stopped ? (
          <div style={{ marginTop: 20, padding: '16px 16px 8px', borderRadius: 12, border: `1px solid ${line}`, background: '#FFFFFF' }}>
            <p style={{ ...type.meta, margin: 0 }}>Your experiment, until Nov 9</p>
            <p style={{ ...type.body, color: ink, margin: '2px 0 0' }}>If I have a free hour on a work day, then I will spend it with someone.</p>
            <p style={{ ...type.ui, color: ink, margin: '12px 0 8px' }}>Did you do it today?</p>
            <div style={{ display: 'flex', gap: 8 }}>
              {(['yes', 'no'] as const).map((v) => (
                <button key={v} type="button" aria-pressed={did === v} onClick={() => setDid(v)} style={{ ...type.ui, flex: 1, minHeight: 44, borderRadius: 10, border: `1.5px solid ${did === v ? directionalAccent : '#DAD3C3'}`, background: did === v ? '#FBEEE8' : '#FFFFFF', color: ink, cursor: 'pointer' }}>{v === 'yes' ? 'Yes' : 'Not today'}</button>
              ))}
            </div>
            <TextLink onClick={() => setStopped(true)}>Stop this experiment</TextLink>
          </div>
        ) : (
          <p style={{ ...type.meta, margin: '16px 0 0' }}>Experiment stopped. The days you answered still count in your next review.</p>
        )}
        <button type="button" className="font-sans font-medium" style={{ ...type.ui, marginTop: 20, padding: 15, borderRadius: 10, border: 0, background: '#262420', color: '#F7F4ED' }}>Next</button>
      </div>
    </main>
  )
}

export default function InsightView({ s, t, id }: { s: InsightViewId; t: number | null; id: string | null }) {
  useLabFrame(t, id)
  switch (s) {
    case 'practice': return <Practice />
    case 'week': return <ClusterReview period="week" start={null} />
    case 'week-energized': return <ClusterReview period="week" start={ACTIVITY.facet} />
    case 'week-steady': return <ClusterReview period="week" start={SELF_DISC.facet} />
    case 'month': return <ClusterReview period="month" start={null} />
    case 'month-energized': return <ClusterReview period="month" start={ACTIVITY.facet} />
    case 'month-steady': return <ClusterReview period="month" start={SELF_DISC.facet} />
    case 'month-alert': return <ClusterReview period="month" start={ANXIOUS.facet} />
    case 'checkin-exp': return <CheckInExperiment />
  }
}
