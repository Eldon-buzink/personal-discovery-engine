'use client'

// Report lab: the review loop screens (week for noticing, month for learning
// and trying, quarter for deciding) for the demo person in scenario.ts. One
// screen per ?s=; the board (page.tsx) shows each at 390 and 1280. Sentences
// come from lib/known/reviewLoop.ts and the finding engine; nothing is
// stored. ?t=<ms> pauses every animation at that moment, for the frames.
// All copy is [LAB COPY]. Lab only.

import { useEffect, useState, type ReactNode } from 'react'
import { type, color } from '@/lib/design/type'
import { CLUSTER_COLOURS, type HSL } from '@/lib/known/blobColour'
import { domainOf } from '@/lib/known/traitOrder'
import { checkInOptionWord } from '@/lib/known/checkInOptions'
import { detectFindings, headline, type CheckDay, type Finding, type Tag } from '@/lib/known/findings'
import { counts, mostCommon, type Position } from '@/lib/known/reviewRules'
import { experimentsAllowed, optionsFor } from '@/lib/known/experimentLibrary'
import {
  MISSING_FOR_FINDING, ORDER, TAG_WORD, captureLine, changeSentence, directionSentence, endCoincidence, experimentLine, findingSentence,
  fitSentence, heroTrait, movedLine, quarterFitSentence, rangeEnds, rangeSentence, sustainedLine, underMinimumLine,
} from '@/lib/known/reviewLoop'
import { DayBlobDefs, EASE } from '@/components/known/practice/DayBlob'
import { WordBlob } from '@/components/known/practice/WordBlob'
import { ACTIVITY, ANXIOUS, DAYS, LAST_WEEK, MONTH, NOTICED, NOTICED_QUARTER, PERSON, SELF_DISC, between, untagged, weekdayOfDate, type DemoTrait, type ViewId } from './scenario'

const ink = color.ink, soft = color.body, line = '#E5E1D5'
const colourOf = (facet: string): HSL => CLUSTER_COLOURS[domainOf(facet) ?? 'Neuroticism']
const W = (facet: string, p: Position) => checkInOptionWord(facet, p)
const nDays = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

const week = (t: DemoTrait) => between(t.days, LAST_WEEK, LAST_WEEK + 7)
const month = (t: DemoTrait) => between(t.days, MONTH, DAYS)
const monthWeeks = (t: DemoTrait) => [0, 1, 2, 3].map((k) => between(t.days, MONTH + 7 * k, MONTH + 7 * (k + 1)))

/** The finished experiment in the demo (the week of Oct 26). */
const EXPERIMENT = { if: 'If I have a free hour on a work day,', then: 'then I will spend it with someone.', range: 'Oct 26 – Nov 1', did: ['high', 'high', 'high'] as Position[], didNot: ['mid', 'low', 'high', 'mid'] as Position[] }

// ── Pieces ────────────────────────────────────────────────────────────────────

const Section = ({ children, first }: { children: ReactNode; first?: boolean }) => (
  <section style={{ marginTop: first ? 28 : 40, paddingTop: first ? 0 : 28, borderTop: first ? 0 : `1px solid ${line}` }}>{children}</section>
)
const TraitName = ({ t }: { t: DemoTrait }) => <h2 style={{ ...type.traitWord, color: ink, margin: '0 0 16px' }}>{t.name}</h2>
const Big = ({ children }: { children: ReactNode }) => <p style={{ ...type.display4, color: ink, margin: '20px 0 0' }}>{children}</p>
const Body = ({ children, quiet }: { children: ReactNode; quiet?: boolean }) => <p style={{ ...type.body, color: quiet ? soft : ink, margin: '10px 0 0' }}>{children}</p>
const Meta = ({ children, top = 10 }: { children: ReactNode; top?: number }) => <p style={{ ...type.meta, margin: `${top}px 0 0` }}>{children}</p>
const Chip = ({ children }: { children: ReactNode }) => <span style={{ ...type.ui, color: soft, border: '1px solid #DAD3C3', borderRadius: 999, padding: '2px 10px', display: 'inline-block' }}>{children}</span>
const QuietLink = ({ children, onClick, expanded }: { children: ReactNode; onClick: () => void; expanded?: boolean }) => (
  <button type="button" aria-expanded={expanded} onClick={onClick} style={{ ...type.ui, color: ink, background: 'none', border: 0, padding: 0, minHeight: 44, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>{children}</button>
)
const Pill = ({ on, children, onClick }: { on?: boolean; children: ReactNode; onClick?: () => void }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className="day-ui-fade" style={{ ...type.ui, minHeight: 44, padding: '0 16px', borderRadius: 999, border: `1px solid ${on ? ink : '#DAD3C3'}`, background: on ? ink : 'transparent', color: on ? color.bg : ink, cursor: 'pointer' }}>{children}</button>
)

/** Area-true sizes: a blob's area follows its share; never smaller than its word needs. */
const sizeFor = (share: number, max = 150) => Math.max(76, Math.round(max * Math.sqrt(share)))

/** Week option A: one blob per answer used, low to high, sized by days; the report's answer says so. */
function RangeA({ t, ds, scale = 1, animate = true }: { t: DemoTrait; ds: CheckDay[]; scale?: number; animate?: boolean }) {
  const c = counts(ds)
  const max = Math.max(...ORDER.map((p) => c[p]))
  const shown = ORDER.filter((p) => c[p] > 0 || p === t.report)
  const box = Math.round(sizeFor(1) * scale)
  return (
    <div role="img" aria-label={rangeSentence(t.facet, ds)} style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
      {shown.map((p, i) => (
        <WordBlob key={p} seed={`${t.facet}-${p}`} colour={colourOf(t.facet)} word={W(t.facet, p)} size={Math.round(sizeFor(c[p] / max) * scale)} box={box} state={c[p] ? 'filled' : 'faint'} index={i} animate={animate}
          caption={<>{nDays(c[p])}{p === t.report && <><br />Your report</>}</>} />
      ))}
    </div>
  )
}

/** Week option B: the most common answer as one big blob, the others as satellites on their side of it (lower answers left, higher right). */
function RangeB({ t, ds }: { t: DemoTrait; ds: CheckDay[] }) {
  const c = counts(ds)
  const top = mostCommon(ds) ?? ORDER.filter((p) => c[p] > 0)[0]
  const others = ORDER.filter((p) => p !== top && (c[p] > 0 || p === t.report))
  const big = 168
  const caption = (p: Position) => <>{nDays(c[p])}{p === t.report && <><br />Your report</>}</>
  const left = others.filter((p) => ORDER.indexOf(p) < ORDER.indexOf(top)), right = others.filter((p) => ORDER.indexOf(p) > ORDER.indexOf(top))
  const place = (side: Position[], isLeft: boolean) => side.map((p, i) => {
    const s = Math.max(76, Math.round(big * Math.sqrt(c[p] / c[top]) * 0.8))
    const y = side.length === 1 ? (isLeft ? 120 : 0) : i * 130
    return (
      <WordBlob key={p} seed={`${t.facet}-${p}`} colour={colourOf(t.facet)} word={W(t.facet, p)} size={s} state={c[p] ? 'filled' : 'faint'} index={1 + others.indexOf(p)} animate caption={caption(p)}
        style={{ position: 'absolute', top: y, [isLeft ? 'left' : 'right']: 0 }} />
    )
  })
  return (
    <div role="img" aria-label={rangeSentence(t.facet, ds)} style={{ position: 'relative', width: 340, maxWidth: '100%', height: 270, margin: '0 auto' }}>
      <WordBlob seed={`${t.facet}-${top}`} colour={colourOf(t.facet)} word={W(t.facet, top)} size={big} index={0} animate caption={caption(top)} style={{ position: 'absolute', top: 20, left: '50%', marginLeft: -big / 2 }} />
      {place(left, true)}
      {place(right, false)}
    </div>
  )
}

/** One note from each end of the week's range (the most recent with a note), in large serif, with its tags. */
function EndNotes({ t, ds, tagged }: { t: DemoTrait; ds: CheckDay[]; tagged: boolean }) {
  const ends = rangeEnds(ds)
  if (!ends) return null
  const notes = [ends.high, ends.low].map((p) => [...ds].reverse().find((d) => d.position === p && d.note)).filter((d): d is CheckDay => !!d)
  if (!notes.length) return null
  return (
    <div style={{ marginTop: 28, display: 'grid', gap: 22 }}>
      {notes.map((d) => (
        <div key={d.date}>
          <p style={{ ...type.meta, margin: 0 }}>{weekdayOfDate(d.date)}, {W(t.facet, d.position)}</p>
          <p style={{ ...type.display3, color: ink, margin: '4px 0 0' }}>{d.note}</p>
          {tagged && d.tags.length > 0 && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>{d.tags.map((g) => <Chip key={g}>{TAG_WORD[g]}</Chip>)}</div>}
        </div>
      ))}
    </div>
  )
}

/** "What did you notice about this trait this week?" with Save and Nothing new (user_learnings). */
function NoticeQuestion() {
  const [text, setText] = useState('')
  const [saved, setSaved] = useState<null | 'text' | 'nothing'>(null)
  if (saved) return <Body quiet>{saved === 'text' ? 'Saved. It will be in your month review.' : 'Saved as nothing new this week.'}</Body>
  return (
    <div style={{ marginTop: 28 }}>
      <label htmlFor="noticed" style={{ ...type.body, color: ink, display: 'block' }}>What did you notice about this trait this week?</label>
      <textarea id="noticed" value={text} maxLength={280} onChange={(e) => setText(e.target.value)} placeholder="A line is plenty" rows={2}
        style={{ ...type.body, width: '100%', boxSizing: 'border-box', marginTop: 8, padding: 12, borderRadius: 12, border: '1px solid #DAD3C3', background: 'transparent', color: ink, resize: 'vertical' }} />
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginTop: 8 }}>
        <Pill on={!!text.trim()} onClick={() => text.trim() && setSaved('text')}>Save</Pill>
        <QuietLink onClick={() => setSaved('nothing')}>Nothing new</QuietLink>
      </div>
      <Meta top={4}>Only you can see this. You can delete it any time.</Meta>
    </div>
  )
}

/** The hero trait's week: range visual, range sentence, direction, notes, the coincidence line. */
function WeekTrait({ t, ds, visual, tagged, compact }: { t: DemoTrait; ds: CheckDay[]; visual: 'A' | 'B'; tagged: boolean; compact?: boolean }) {
  const coincidence = tagged ? endCoincidence(t.facet, ds) : null
  return (
    <>
      <TraitName t={t} />
      {visual === 'A' || compact ? <RangeA t={t} ds={ds} scale={compact ? 0.8 : 1} /> : <RangeB t={t} ds={ds} />}
      <Big>{rangeSentence(t.facet, ds)}</Big>
      <Body quiet>{directionSentence(t.facet, ds, t.report)}</Body>
      {!compact && <EndNotes t={t} ds={ds} tagged={tagged} />}
      {coincidence && <Body>{coincidence}</Body>}
    </>
  )
}

// ── Screens ───────────────────────────────────────────────────────────────────

function Screen({ range, title, children }: { range: string; title: string; children: ReactNode }) {
  return (
    <main style={{ minHeight: '100vh', background: color.bg, padding: '20px 16px 64px' }}>
      <DayBlobDefs />
      <style>{`
        @keyframes loopSlide { from { transform: translateX(var(--dx)); } to { transform: none; } }
        .loop-slide { animation: loopSlide 600ms ${EASE} both; }
        @media (prefers-reduced-motion: reduce) { .loop-slide { animation: none; } }
      `}</style>
      <div style={{ maxWidth: 600, margin: '0 auto' }}>
        <p style={{ ...type.meta, margin: '0 0 16px', color: '#B4532A' }}>[LAB COPY] Every line on this screen is a draft.</p>
        <p style={{ ...type.meta, margin: 0 }}>{range}</p>
        <h1 style={{ ...type.display2, color: ink, margin: '2px 0 0' }}>{title}</h1>
        {children}
      </div>
    </main>
  )
}

function Week({ visual, tagged = true, moreOpen = false }: { visual: 'A' | 'B'; tagged?: boolean; moreOpen?: boolean }) {
  const [open, setOpen] = useState(moreOpen)
  const traits = PERSON.map((t) => ({ ...t, days: tagged ? week(t) : untagged(week(t)) }))
  const hero = heroTrait(traits)!
  const shown = traits.filter((t) => t.days.length >= 3)
  const rest = shown.filter((t) => t.facet !== hero.facet)
  const under = traits.filter((t) => t.days.length < 3).length
  const heroDemo = PERSON.find((t) => t.facet === hero.facet)!
  const capture = captureLine(tagged ? week(heroDemo) : untagged(week(heroDemo)))
  return (
    <Screen range="Oct 26 – Nov 1" title="Your week">
      <Section first>
        <WeekTrait t={heroDemo} ds={hero.days} visual={visual} tagged={tagged} />
        {capture && <Meta top={16}>{capture}</Meta>}
        <NoticeQuestion />
      </Section>
      {rest.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <QuietLink expanded={open} onClick={() => setOpen(!open)}>{open ? 'Less' : `More (${rest.length})`}</QuietLink>
          {open && rest.map((t) => <Section key={t.facet}><WeekTrait t={PERSON.find((p) => p.facet === t.facet)!} ds={t.days} visual="A" tagged={tagged} compact /></Section>)}
        </div>
      )}
      {under > 0 && <Meta top={28}>{underMinimumLine(under)}</Meta>}
    </Screen>
  )
}

/** The days behind a finding, by group. */
function groupsOf(f: Finding, ds: CheckDay[]): [CheckDay[], CheckDay[]] {
  const inGroup = (d: CheckDay, g: Tag | 'others', other: Tag | 'others') => (g === 'others' ? !d.tags.includes(other as Tag) : d.tags.includes(g) && (other === 'others' || !d.tags.includes(other)))
  return [ds.filter((d) => inGroup(d, f.a, f.b)), ds.filter((d) => inGroup(d, f.b, f.a))]
}
const groupName = (g: Tag | 'others') => (g === 'others' ? 'Other days' : `${TAG_WORD[g]} days`)

/** Two blobs with the same answer word, sized by its share in each group, the count under each. */
function ContextBlobs({ t, answer, groups }: { t: DemoTrait; answer: Position; groups: { name: string; count: number; total: number }[] }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
      {groups.map((g, i) => (
        <WordBlob key={g.name} seed={`${t.facet}-${answer}-${i}`} colour={colourOf(t.facet)} word={W(t.facet, answer)} size={sizeFor(g.total ? g.count / g.total : 0, 160)} box={160}
          state={g.count > g.total / 2 ? 'filled' : 'faint'} index={i} animate caption={<>{g.name}<br />{g.count} of {g.total}</>} />
      ))}
    </div>
  )
}

function YourRead() {
  const [read, setRead] = useState<string | null>(null)
  return (
    <div style={{ marginTop: 24 }}>
      <p style={{ ...type.body, color: ink, margin: '0 0 10px' }}>What do you make of this?</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{['That fits', 'That surprises me', 'Not sure'].map((c) => <Pill key={c} on={read === c} onClick={() => setRead(c)}>{c}</Pill>)}</div>
      <Meta top={6}>Only you decide what it means.</Meta>
    </div>
  )
}

function SeeEveryDay({ t, f, ds }: { t: DemoTrait; f: Finding; ds: CheckDay[] }) {
  const [open, setOpen] = useState(false)
  const groups = groupsOf(f, ds)
  return (
    <div style={{ marginTop: 4 }}>
      <QuietLink expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide the days' : 'See every day'}</QuietLink>
      {open && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginTop: 4 }}>
          {groups.map((g, gi) => (
            <div key={gi}>
              <p style={{ ...type.ui, color: ink, margin: '0 0 4px' }}>{groupName(gi === 0 ? f.a : f.b)}</p>
              {g.map((d) => <p key={d.date} style={{ ...type.meta, color: d.position === f.answer ? ink : undefined, margin: 0 }}>{weekdayOfDate(d.date).slice(0, 3)} {d.date.slice(5).replace('-', '/')}, {W(t.facet, d.position)}</p>)}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Moved({ t }: { t: DemoTrait }) {
  const sustained = sustainedLine(t.facet, monthWeeks(t), t.report)
  return (
    <>
      <Body quiet>{movedLine(t.facet, monthWeeks(t))}</Body>
      {sustained && <Body quiet>{sustained}</Body>}
    </>
  )
}

function NoticedLines({ items }: { items: { week: string; text: string }[] }) {
  const real = items.filter((n) => n.text !== 'Nothing new')
  if (!real.length) return null
  return (
    <div style={{ marginTop: 24, display: 'grid', gap: 12 }}>
      <p style={{ ...type.meta, margin: 0 }}>What you noticed</p>
      {real.map((n) => <div key={n.week}><p style={{ ...type.body, color: ink, margin: 0 }}>{n.text}</p><p style={{ ...type.meta, margin: 0 }}>{n.week}</p></div>)}
    </div>
  )
}

/** "Want to try something small?": 1 to 3 approved options (drafts in the lab) or your own, for one week. */
function TrySmall({ t, f }: { t: DemoTrait; f: Finding | null }) {
  const [open, setOpen] = useState(false)
  const [chosen, setChosen] = useState<string | null>(null)
  const [own, setOwn] = useState({ if: '', then: '' })
  const [started, setStarted] = useState(false)
  if (!experimentsAllowed(t.facet)) return null
  const opts = f && f.a !== 'others' ? optionsFor(t.facet, f.answer, f.a, { includeDrafts: true }) : optionsFor(t.facet, mostCommon(month(t)) ?? 'mid', 'other', { includeDrafts: true }).filter((o) => o.tag === 'any')
  if (started) return <Body quiet>Starts Monday, for one week. Each check-in will ask if you did it. You can stop any time.</Body>
  const input = { ...type.body, width: '100%', boxSizing: 'border-box', padding: 10, borderRadius: 10, border: '1px solid #DAD3C3', background: 'transparent', color: ink } as const
  return (
    <div style={{ marginTop: 20 }}>
      <QuietLink expanded={open} onClick={() => setOpen(!open)}>Want to try something small?</QuietLink>
      {open && (
        <div style={{ display: 'grid', gap: 8, marginTop: 4 }}>
          <Meta top={0}>For one week. You can stop any time.</Meta>
          {opts.map((o) => (
            <button key={o.id} type="button" aria-pressed={chosen === o.id} onClick={() => setChosen(o.id)} className="day-ui-fade"
              style={{ textAlign: 'left', padding: '12px 14px', borderRadius: 14, border: `1px solid ${chosen === o.id ? ink : line}`, background: 'transparent', cursor: 'pointer', ...type.body, color: ink }}>
              {o.if} {o.then}<span style={{ ...type.meta, display: 'block' }}>Draft, not approved yet</span>
            </button>
          ))}
          <button type="button" aria-pressed={chosen === 'own'} onClick={() => setChosen('own')} className="day-ui-fade"
            style={{ textAlign: 'left', padding: '12px 14px', borderRadius: 14, border: `1px solid ${chosen === 'own' ? ink : line}`, background: 'transparent', cursor: 'pointer', ...type.body, color: ink }}>Write your own</button>
          {chosen === 'own' && (
            <div style={{ display: 'grid', gap: 6 }}>
              <label style={{ ...type.meta }}>If<input value={own.if} maxLength={80} onChange={(e) => setOwn({ ...own, if: e.target.value })} placeholder="I have a free hour" style={input} /></label>
              <label style={{ ...type.meta }}>then I will<input value={own.then} maxLength={80} onChange={(e) => setOwn({ ...own, then: e.target.value })} placeholder="call someone" style={input} /></label>
            </div>
          )}
          <div><Pill on={!!chosen} onClick={() => chosen && setStarted(true)}>Start on Monday</Pill></div>
        </div>
      )}
    </div>
  )
}

function DoneForNow() {
  const [done, setDone] = useState(false)
  return done
    ? <Meta top={28}>Paused. Your check-ins and what you noticed stay. You can pick it up again any time.</Meta>
    : <div style={{ marginTop: 28 }}><QuietLink onClick={() => setDone(true)}>Done with this for now</QuietLink></div>
}

function MonthFinding({ t }: { t: DemoTrait }) {
  const ds = month(t)
  const { headline: f, more } = headline(detectFindings(ds))
  const [showMore, setShowMore] = useState(false)
  if (!f) return null
  return (
    <Screen range="Oct 5 – Nov 1" title="Your month">
      <Section first>
        <TraitName t={t} />
        <ContextBlobs t={t} answer={f.answer} groups={[{ name: groupName(f.a), count: f.aCount, total: f.aTotal }, { name: groupName(f.b), count: f.bCount, total: f.bTotal }]} />
        <Big>{findingSentence(t.facet, f)}</Big>
        <SeeEveryDay t={t} f={f} ds={ds} />
        {more.length > 0 && (
          <div>
            <QuietLink expanded={showMore} onClick={() => setShowMore(!showMore)}>{`${more.length} more`}</QuietLink>
            {showMore && more.map((m) => <Body key={m.key}>{findingSentence(t.facet, m)}</Body>)}
          </div>
        )}
        <YourRead />
      </Section>
      <Section>
        <Moved t={t} />
        <NoticedLines items={t.facet === ACTIVITY.facet ? NOTICED : []} />
        <TrySmall t={t} f={f} />
        <DoneForNow />
      </Section>
    </Screen>
  )
}

function MonthNoFinding({ t }: { t: DemoTrait }) {
  const ds = month(t)
  return (
    <Screen range="Oct 5 – Nov 1" title="Your month">
      <Section first>
        <TraitName t={t} />
        <RangeA t={t} ds={ds} />
        <Big>{fitSentence(t.facet, ds, t.report)}</Big>
        <Meta top={12}>{MISSING_FOR_FINDING}</Meta>
      </Section>
      <Section>
        <Moved t={t} />
        <TrySmall t={t} f={null} />
      </Section>
    </Screen>
  )
}

function MonthExperiment({ t }: { t: DemoTrait }) {
  const [choice, setChoice] = useState<string | null>(null)
  const answer: Position = 'high'
  const n = (ps: Position[]) => ps.filter((p) => p === answer).length
  return (
    <Screen range="Oct 5 – Nov 1" title="Your month">
      <Section first>
        <TraitName t={t} />
        <p style={{ ...type.meta, margin: '0 0 4px' }}>Your experiment, {EXPERIMENT.range}</p>
        <p style={{ ...type.body, color: ink, margin: '0 0 20px' }}>{EXPERIMENT.if} {EXPERIMENT.then}</p>
        <ContextBlobs t={t} answer={answer} groups={[{ name: 'Days you did it', count: n(EXPERIMENT.did), total: EXPERIMENT.did.length }, { name: "Days you didn't", count: n(EXPERIMENT.didNot), total: EXPERIMENT.didNot.length }]} />
        <Big>{experimentLine(t.facet, answer, EXPERIMENT.did, EXPERIMENT.didNot)}</Big>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 16 }}>{['Keep going', 'Change it', 'Stop'].map((c) => <Pill key={c} on={choice === c} onClick={() => setChoice(c)}>{c}</Pill>)}</div>
        {choice && <Meta top={8}>{choice === 'Keep going' ? 'It carries on for another week.' : choice === 'Change it' ? 'Pick a new one from your month review.' : 'Stopped. The result stays in your quarter review.'}</Meta>}
        <YourRead />
        <DoneForNow />
      </Section>
    </Screen>
  )
}

/** Report and quarter: two blobs, or one overlapping pair when the words match. Only the first trait's quarter blob moves in. */
function ReportVsQuarter({ t, moves }: { t: DemoTrait; moves: boolean }) {
  const top = mostCommon(t.days)
  const same = top === t.report
  const colour = colourOf(t.facet)
  const size = 132
  const quarter = top && (
    <div className={moves ? 'loop-slide' : undefined} style={{ ['--dx' as string]: '40px', marginLeft: same ? -size * 0.55 : 0 }}>
      <WordBlob seed={`${t.facet}-quarter`} colour={colour} word={W(t.facet, top)} size={size} caption={same ? undefined : 'This quarter'} />
    </div>
  )
  return (
    <div role="img" aria-label={quarterFitSentence(t.facet, t.days, t.report)}>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', gap: same ? 0 : 20 }}>
        <WordBlob seed={`${t.facet}-report`} colour={colour} word={same ? '' : W(t.facet, t.report)} size={size} state={same ? 'filled' : 'faint'} caption={same ? undefined : 'Your report'} />
        {quarter}
      </div>
      {same && <p style={{ ...type.meta, textAlign: 'center', margin: '4px 0 0' }}>Your report and this quarter</p>}
    </div>
  )
}

function Quarter() {
  const [decision, setDecision] = useState<string | null>(null)
  const traits = [ACTIVITY, SELF_DISC]
  return (
    <Screen range="Aug 3 – Nov 1" title="Your quarter">
      {traits.map((t, i) => (
        <Section key={t.facet} first={i === 0}>
          <TraitName t={t} />
          <ReportVsQuarter t={t} moves={i === 0} />
          <Big>{quarterFitSentence(t.facet, t.days, t.report)}</Big>
          <Body quiet>{changeSentence(t.facet, between(t.days, 0, 28), between(t.days, MONTH, DAYS))}</Body>
          {t.facet === ACTIVITY.facet && (
            <div style={{ marginTop: 20 }}>
              <p style={{ ...type.meta, margin: 0 }}>Your experiment, {EXPERIMENT.range}</p>
              <Body>{EXPERIMENT.if} {EXPERIMENT.then}</Body>
              <Body quiet>{experimentLine(t.facet, 'high', EXPERIMENT.did, EXPERIMENT.didNot)}</Body>
            </div>
          )}
          {t.facet === ACTIVITY.facet && <NoticedLines items={NOTICED_QUARTER} />}
        </Section>
      ))}
      <Section>
        <h2 style={{ ...type.display3, color: ink, margin: 0 }}>Still the right traits?</h2>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>{['Keep going', 'Make changes'].map((c) => <Pill key={c} on={decision === c} onClick={() => setDecision(c)}>{c}</Pill>)}</div>
        {decision && <Meta top={8}>{decision === 'Keep going' ? 'Your next quarter starts Monday with the same traits.' : 'You can swap, pause or add a trait in Manage.'}</Meta>}
      </Section>
    </Screen>
  )
}

// ── The view ──────────────────────────────────────────────────────────────────

/** Pause every animation at t ms (the frames), and report the page height to the board. */
function useLabFrame(t: number | null, id: string | null) {
  useEffect(() => {
    if (t === null) return
    const raf = requestAnimationFrame(() => {
      for (const a of document.getAnimations()) { a.pause(); a.currentTime = t }
    })
    return () => cancelAnimationFrame(raf)
  }, [t])
  useEffect(() => {
    if (!id || window.parent === window) return
    const post = () => window.parent.postMessage({ loopFrame: id, height: Math.ceil((document.querySelector('main > div')?.getBoundingClientRect().bottom ?? 0) + window.scrollY + 64) }, window.location.origin)
    post()
    const ro = new ResizeObserver(post)
    ro.observe(document.body)
    return () => ro.disconnect()
  }, [id])
}

export default function LoopView({ s, t, id }: { s: ViewId; t: number | null; id: string | null }) {
  useLabFrame(t, id)
  switch (s) {
    case 'week-a': return <Week visual="A" />
    case 'week-b': return <Week visual="B" />
    case 'week-untagged': return <Week visual="A" tagged={false} />
    case 'week-more': return <Week visual="A" moreOpen />
    case 'month-finding': return <MonthFinding t={ACTIVITY} />
    case 'month-nofinding': return <MonthNoFinding t={SELF_DISC} />
    case 'month-experiment': return <MonthExperiment t={ACTIVITY} />
    case 'month-excluded': return <MonthFinding t={ANXIOUS} />
    case 'quarter': return <Quarter />
  }
}
