'use client'

// Report lab, Phase 2: the review loop (notice, learn, your read, try, check).
// The seeded person (scenario.ts) and the real finding engine
// (lib/known/findings.ts, FINDING_RULE) and experiment library (drafts).
// All copy is [LAB COPY]. Every animated moment has a Replay button so its
// frames can be captured. Nothing is stored. Lab only.

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { type } from '@/lib/design/type'
import { CLUSTER_COLOURS, type HSL } from '@/lib/known/blobColour'
import { domainOf } from '@/lib/known/traitOrder'
import { checkInOptionWord, getCheckInPrompt } from '@/lib/known/checkInOptions'
import { FINDING_RULE, collecting, detectFindings, headline, type CheckDay, type Finding, type Tag } from '@/lib/known/findings'
import { counts, mostCommon, POSITIONS, standoutDays, type Position } from '@/lib/known/reviewRules'
import { optionsFor } from '@/lib/known/experimentLibrary'
import { useTraitLibrary } from '@/components/known/practice/TraitLibraryLink'
import { DayBlob, DayBlobDefs } from '@/components/known/practice/DayBlob'
import { ANXIETY, PERSON, dateOf, inDays, weekdayOf, type SeedTrait } from './scenario'

const ink = '#262420', soft = '#56534D', muted = '#8C8A83', line = '#E5E1D5'
const LAB = '[LAB COPY] '
const TAG_NAME: Record<Tag | 'rest', string> = { people: 'People', alone: 'Time alone', work: 'Work', rest: 'Rest', other: 'Something else' }
const colourOf = (facet: string): HSL => CLUSTER_COLOURS[domainOf(facet) ?? 'Neuroticism']
const W = (facet: string, p: Position) => checkInOptionWord(facet, p)
const groupName = (g: Tag | 'rest', other: Tag | 'rest') => (g === 'rest' ? (other === 'rest' ? 'Other days' : 'Other days') : `${TAG_NAME[g]} days`)

const SOCIAL = PERSON[0], TAKE = PERSON[2], AESTHETIC = PERSON[3]
const MONTH = (t: SeedTrait) => inDays(t.days, 7, 35)
const WEEK = (t: SeedTrait) => inDays(t.days, 28, 35)

/** The two groups behind a finding. */
function groupsOf(f: Finding, days: CheckDay[]): [CheckDay[], CheckDay[]] {
  const has = (d: CheckDay, g: Tag | 'rest', other: Tag | 'rest') => (g === 'rest' ? !d.tags.includes(other as Tag) : d.tags.includes(g) && (other === 'rest' || !d.tags.includes(other)))
  return [days.filter((d) => has(d, f.a, f.b)), days.filter((d) => has(d, f.b, f.a))]
}

/** "On days tagged People, 10 of 11 Social check-ins were Gregarious. On other days, none were." */
function findingSentence(t: SeedTrait, f: Finding, days: CheckDay[]): string {
  const [, B] = groupsOf(f, days)
  const bTop = mostCommon(B)
  const bTopCount = bTop ? B.filter((d) => d.position === bTop).length : 0
  const first = `On days tagged ${TAG_NAME[f.a as Tag]}, ${f.aCount} of ${f.aTotal} ${t.name} check-ins were ${W(t.facet, f.answer)}.`
  const where = f.b === 'rest' ? 'On other days' : `On days tagged ${TAG_NAME[f.b]}`
  const second = bTop && bTop !== f.answer && bTopCount > B.length / 2
    ? `${where}, ${bTopCount} of ${B.length} were ${W(t.facet, bTop)}.`
    : `${where}, ${f.bCount === 0 ? 'none were' : `${f.bCount} of ${f.bTotal} ${f.bCount === 1 ? 'was' : 'were'}`}.`
  return LAB + `${first} ${second}`
}

// ── Pieces ────────────────────────────────────────────────────────────────────

const Frame = ({ title, note, children, id }: { title: string; note: string; children: ReactNode; id?: string }) => (
  <section id={id} data-frame={id} style={{ width: 380, maxWidth: '100%' }}>
    <h2 style={{ ...type.display4, color: ink, margin: '0 0 4px' }}>{title}</h2>
    <p style={{ ...type.meta, margin: '0 0 10px' }}>{note}</p>
    <div style={{ background: '#F7F4ED', border: `1px solid ${line}`, borderRadius: 24, padding: '24px 20px', textAlign: 'center' }}>{children}</div>
  </section>
)
const Replay = ({ onClick, id }: { onClick: () => void; id: string }) => (
  <button type="button" data-replay={id} onClick={onClick} style={{ ...type.meta, background: 'none', border: 0, textDecoration: 'underline', cursor: 'pointer', minHeight: 32, marginTop: 8 }}>Replay</button>
)
const Pill = ({ on, children, onClick }: { on?: boolean; children: ReactNode; onClick?: () => void }) => (
  <button type="button" aria-pressed={on} onClick={onClick} style={{ ...type.ui, minHeight: 40, padding: '0 14px', borderRadius: 999, border: `1px solid ${on ? ink : '#DAD3C3'}`, background: on ? ink : 'transparent', color: on ? '#F7F4ED' : ink, cursor: 'pointer' }}>{children}</button>
)
const LinkBtn = ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
  <button type="button" onClick={onClick} style={{ ...type.ui, color: ink, background: 'none', border: 0, padding: 0, minHeight: 44, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>{children}</button>
)

/** Comparison design C1: two groups side by side, one blob per day; days on the group's main answer filled, others hollow. */
function CompareColumns({ t, f, days, k }: { t: SeedTrait; f: Finding; days: CheckDay[]; k: number }) {
  const groups = groupsOf(f, days)
  const colour = colourOf(t.facet)
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 16 }}>
      {groups.map((g, gi) => {
        const name = gi === 0 ? groupName(f.a, f.b) : groupName(f.b, f.a)
        const top = mostCommon(g)
        const n = top ? g.filter((d) => d.position === top).length : 0
        return (
          <div key={gi}>
            <p style={{ ...type.ui, color: ink, margin: '0 0 8px' }}>{name}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 2, justifyContent: 'center', maxWidth: 150, margin: '0 auto' }}>
              {g.map((d, i) => <DayBlob key={`${k}-${d.date}`} seed={`${t.facet}-${d.date}`} colour={colour} size={22} state={d.position === top ? 'filled' : 'hollow'} index={i} animate />)}
            </div>
            <p style={{ ...type.meta, margin: '8px 0 0' }}>{top ? `${n} of ${g.length} ${W(t.facet, top)}` : `${g.length} days, no single answer`}</p>
          </div>
        )
      })}
    </div>
  )
}

/** Comparison design C2: per group, one row per answer with that many blobs; the full mix, n in the title. */
function CompareRows({ t, f, days, k }: { t: SeedTrait; f: Finding; days: CheckDay[]; k: number }) {
  const groups = groupsOf(f, days)
  const colour = colourOf(t.facet)
  return (
    <div style={{ marginTop: 16, display: 'grid', gap: 14 }}>
      {groups.map((g, gi) => {
        const c = counts(g)
        return (
          <div key={gi}>
            <p style={{ ...type.ui, color: ink, margin: '0 0 6px' }}>{gi === 0 ? groupName(f.a, f.b) : groupName(f.b, f.a)} <span style={{ ...type.meta }}>({g.length} days)</span></p>
            {[...POSITIONS].reverse().map((p) => (
              <div key={p} style={{ display: 'grid', gridTemplateColumns: '92px 1fr', alignItems: 'center', minHeight: 24 }}>
                <span style={{ ...type.meta, textAlign: 'right', paddingRight: 10 }}>{W(t.facet, p)}</span>
                <span style={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {c[p] === 0 ? <span style={{ ...type.meta, color: '#C9C5BA' }}>none</span> : Array.from({ length: c[p] }, (_, i) => <DayBlob key={`${k}-${p}-${i}`} seed={`${t.facet}-${gi}-${p}-${i}`} colour={colour} size={18} state="filled" index={i} animate />)}
                </span>
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}

/** The review opening: the tracked traits settle in, the finding fades in, then the comparison fills. */
function ReviewOpening({ design }: { design: 'columns' | 'rows' }) {
  const [k, setK] = useState(0)
  const [more, setMore] = useState(false)
  const days = MONTH(SOCIAL)
  const { headline: h, more: rest } = headline(detectFindings(days))
  return (
    <div key={k}>
      <p style={{ ...type.meta, margin: 0 }}>{LAB}Oct 5 – Nov 1 · 4 weeks</p>
      <div aria-hidden="true" style={{ display: 'flex', justifyContent: 'center', gap: 4, margin: '12px 0 6px' }}>
        {PERSON.map((t, i) => <DayBlob key={t.facet} seed={`hero-${t.facet}`} colour={colourOf(t.facet)} size={34} state={t === AESTHETIC ? 'faint' : 'filled'} index={i} settle animate />)}
      </div>
      <p className="day-blob-fade" style={{ ...type.display4, color: ink, margin: '8px 0 0', animationDuration: '500ms', animationDelay: '200ms' }}>{h && findingSentence(SOCIAL, h, days)}</p>
      <div className="day-blob-fade" style={{ animationDelay: '400ms' }}>
        {h && (design === 'columns' ? <CompareColumns t={SOCIAL} f={h} days={days} k={k} /> : <CompareRows t={SOCIAL} f={h} days={days} k={k} />)}
      </div>
      {rest.length > 0 && <LinkBtn onClick={() => setMore(!more)}>{more ? 'Less' : `More (${rest.length})`}</LinkBtn>}
      {more && rest.map((f) => <p key={f.key} style={{ ...type.body, color: soft, margin: '6px 0 0' }}>{findingSentence(SOCIAL, f, days)}</p>)}
      <div><Replay id={`opening-${design}`} onClick={() => setK(k + 1)} /></div>
    </div>
  )
}

/** Not enough yet: hollow blobs filling toward 3 with and 3 without; the standout fallback when there are no tags. */
function NoFindingYet() {
  // Early on (the first days of a new trait): 2 People days, 1 other day so far.
  const early = collecting(SOCIAL.days.slice(0, 3), 'people')
  // Later: enough days in both groups, but no difference clear enough yet.
  const later = collecting(WEEK(SOCIAL), 'people')
  const colour = colourOf(SOCIAL.facet)
  const slots = (have: number, need: number) => Array.from({ length: need }, (_, i) => <DayBlob key={i} seed={`slot-${have}-${i}`} colour={colour} size={22} state={i < have ? 'filled' : 'faint'} index={i} animate />)
  const groups = (c: typeof early) => (
    <div style={{ display: 'flex', justifyContent: 'center', gap: 28 }}>
      <div><p style={{ ...type.meta, margin: '0 0 6px' }}>People days</p><div style={{ display: 'flex', gap: 2 }}>{slots(Math.min(c.need, c.withTag), c.need)}</div></div>
      <div><p style={{ ...type.meta, margin: '0 0 6px' }}>Other days</p><div style={{ display: 'flex', gap: 2 }}>{slots(Math.min(c.need, c.without), c.need)}</div></div>
    </div>
  )
  const take = WEEK(TAKE)
  const outs = standoutDays(take.map((d) => ({ ...d, weekday: weekdayOf(Math.round((Date.parse(d.date) - Date.parse(dateOf(0))) / 86_400_000)) })))
  return (
    <div>
      <p style={{ ...type.meta, margin: 0 }}>{LAB}This week</p>
      <p style={{ ...type.display4, color: ink, margin: '6px 0 4px' }}>{LAB}Not enough for a finding about Social yet.</p>
      <p style={{ ...type.body, color: soft, margin: '0 0 12px' }}>{LAB}Needs {FINDING_RULE.minDays} days with a tag and {FINDING_RULE.minDays} days without.</p>
      {groups(early)}
      <p style={{ ...type.meta, margin: '18px 0 8px' }}>{LAB}A few weeks later</p>
      {groups(later)}
      <p style={{ ...type.body, color: soft, margin: '10px 0 0' }}>{LAB}Enough days to compare. A difference shows here once it is clear, which usually takes a few weeks.</p>
      <div style={{ marginTop: 22, paddingTop: 16, borderTop: `1px solid ${line}` }}>
        <p style={{ ...type.meta, margin: '0 0 4px' }}>{LAB}Take-charge, no tags this week</p>
        <p style={{ ...type.body, color: ink, margin: 0 }}>{LAB}Mostly Poised this week. {outs.map((d) => d.weekday).join(' and ')} {outs.length === 1 ? 'was' : 'were'} {W(TAKE.facet, outs[0]?.position ?? 'high')}.</p>
        <p style={{ ...type.display4, color: ink, margin: '8px 0 0' }}>{LAB}What was different on {outs.length === 1 ? 'that day' : 'those days'}?</p>
      </div>
    </div>
  )
}

/** Your read: R1 a row of three, R2 three soft rows with a blob that settles on the choice. */
function YourRead({ design, onRead }: { design: 'row' | 'stack'; onRead?: (r: string) => void }) {
  const [read, setRead] = useState<string | null>(null)
  const [note, setNote] = useState(false)
  const choices = ['That fits', 'That surprises me', 'Not sure']
  const pick = (c: string) => { setRead(c); onRead?.(c) }
  return (
    <div>
      <p style={{ ...type.display4, color: ink, margin: '0 0 12px' }}>{LAB}What do you make of this?</p>
      {design === 'row' ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>{choices.map((c) => <Pill key={c} on={read === c} onClick={() => pick(c)}>{c}</Pill>)}</div>
      ) : (
        <div style={{ display: 'grid', gap: 6, maxWidth: 280, margin: '0 auto' }}>
          {choices.map((c) => (
            <button key={c} type="button" aria-pressed={read === c} onClick={() => pick(c)} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 48, padding: '0 14px', borderRadius: 14, border: `1px solid ${read === c ? ink : line}`, background: 'transparent', cursor: 'pointer', ...type.body, color: ink, textAlign: 'left' }}>
              <DayBlob key={`${c}-${read === c}`} seed={`read-${c}`} colour={colourOf(SOCIAL.facet)} size={22} state={read === c ? 'filled' : 'hollow'} settle={read === c} />
              {c}
            </button>
          ))}
        </div>
      )}
      {note ? <textarea aria-label="Your note" placeholder="A line or two is plenty" style={{ ...type.body, width: '100%', boxSizing: 'border-box', marginTop: 12, minHeight: 60, padding: 10, borderRadius: 10, border: '1px solid #DAD3C3', background: 'transparent' }} /> : <div><LinkBtn onClick={() => setNote(true)}>Add a note</LinkBtn></div>}
      <p style={{ ...type.meta, margin: '4px 0 0' }}>{LAB}Only you decide what it means.</p>
    </div>
  )
}

/** Try: the offer after "That fits" or "That surprises me". */
function TryOffer() {
  const opts = optionsFor('Gregariousness', 'high', 'people', { includeDrafts: true })
  const [chosen, setChosen] = useState<string | null>(null)
  return (
    <div style={{ textAlign: 'left' }}>
      <p style={{ ...type.display4, color: ink, margin: '0 0 4px', textAlign: 'center' }}>{LAB}Want to try something small?</p>
      <p style={{ ...type.meta, margin: '0 0 12px', textAlign: 'center' }}>{LAB}For one week. You can stop any time.</p>
      <div style={{ display: 'grid', gap: 6 }}>
        {opts.map((o) => (
          <button key={o.id} type="button" aria-pressed={chosen === o.id} onClick={() => setChosen(o.id)} style={{ textAlign: 'left', padding: '12px 14px', borderRadius: 14, border: `1px solid ${chosen === o.id ? ink : line}`, background: 'transparent', cursor: 'pointer', ...type.body, color: ink }}>
            {LAB}{o.if} {o.then}<span style={{ ...type.meta, display: 'block' }}>draft, not approved</span>
          </button>
        ))}
        <div style={{ padding: '12px 14px', borderRadius: 14, border: `1px dashed ${line}`, ...type.body, color: soft }}>
          {LAB}Write your own: If <span style={{ borderBottom: `1px solid ${muted}`, display: 'inline-block', minWidth: 80 }}>&nbsp;</span>, then I will <span style={{ borderBottom: `1px solid ${muted}`, display: 'inline-block', minWidth: 80 }}>&nbsp;</span>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 14 }}><Pill on>{LAB}Start this week</Pill><Pill>{LAB}Not now</Pill></div>
    </div>
  )
}

/** The check-in: option A (blob answers that settle) or B (calm buttons, a blob behind the choice). */
function CheckIn({ design, experiment }: { design: 'A' | 'B'; experiment?: boolean }) {
  const [k, setK] = useState(0)
  const [answer, setAnswer] = useState<Position | null>(null)
  const [tags, setTags] = useState<Tag[]>([])
  const [did, setDid] = useState<boolean | null>(null)
  const [done, setDone] = useState(false)
  const prompt = getCheckInPrompt(SOCIAL.facet)
  const colour = colourOf(SOCIAL.facet)
  const options = [...prompt.options].reverse()
  if (done) {
    return <div key={`d${k}`}><p className="day-blob-fade" style={{ ...type.body, color: soft, margin: '40px 0' }}>{LAB + "Saved. That's today done."}</p><Replay id={`checkin-${design}`} onClick={() => { setDone(false); setAnswer(null); setTags([]); setDid(null); setK(k + 1) }} /></div>
  }
  return (
    <div key={k}>
      <p style={{ ...type.meta, margin: 0 }}>{LAB + "Today's check-in · 1 of 3"}</p>
      <div style={{ position: 'relative', width: 64, height: 64, margin: '10px auto 4px' }}>
        <DayBlob seed="trait-social" colour={colour} size={64} />
        {experiment && <span aria-hidden="true" style={{ position: 'absolute', inset: -6, borderRadius: '50%', boxShadow: `inset 0 0 0 1px ${ink}` }} />}
      </div>
      <p className="font-trait italic font-semibold" style={{ fontSize: 24, color: ink, margin: '0 0 2px' }}>{SOCIAL.name}</p>
      <p style={{ ...type.body, color: soft, margin: '0 0 14px' }}>{prompt.question}</p>
      {design === 'A' ? (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
          {options.map((o) => {
            const chosen = answer === o.id, faded = answer !== null && !chosen
            return (
              <button key={o.id} type="button" data-answer={o.id} aria-pressed={chosen} onClick={() => setAnswer(o.id)} className="day-ui-fade" style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0, width: 100, opacity: faded ? 0.35 : 1 }}>
                <span style={{ position: 'relative', display: 'block', width: 92, height: 92, margin: '0 auto' }}>
                  <DayBlob key={`${o.id}-${chosen}`} seed={`answer-${o.id}`} colour={colour} size={92} state={chosen ? 'filled' : 'faint'} settle={chosen} style={{ position: 'absolute', inset: 0 }} />
                  <span className="font-trait italic font-semibold" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, color: ink }}>{W(SOCIAL.facet, o.id)}</span>
                </span>
                <span style={{ ...type.meta, display: 'block', marginTop: 2 }}>{o.label.split('. ')[1]}</span>
              </button>
            )
          })}
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 8 }}>
          {options.map((o) => {
            const chosen = answer === o.id
            return (
              <button key={o.id} type="button" data-answer={o.id} aria-pressed={chosen} onClick={() => setAnswer(o.id)} style={{ position: 'relative', overflow: 'hidden', minHeight: 56, padding: '0 16px', borderRadius: 16, border: `1px solid ${chosen ? ink : line}`, background: 'transparent', cursor: 'pointer', textAlign: 'left', ...type.body, color: ink }}>
                {chosen && <DayBlob key={`b-${o.id}`} seed={`answerb-${o.id}`} colour={colour} size={150} settle style={{ position: 'absolute', left: -30, top: -46, opacity: 0.55 }} />}
                <span style={{ position: 'relative' }}><span className="font-trait italic font-semibold">{W(SOCIAL.facet, o.id)}.</span> {o.label.split('. ')[1]}</span>
              </button>
            )
          })}
        </div>
      )}
      {answer && (
        <div className="day-blob-fade" style={{ marginTop: 16, animationDuration: '300ms' }}>
          <p style={{ ...type.meta, margin: '0 0 8px' }}>{LAB}Anything it came with? Optional</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
            {(['work', 'people', 'alone', 'rest', 'other'] as Tag[]).map((t) => <Pill key={t} on={tags.includes(t)} onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}>{TAG_NAME[t]}</Pill>)}
          </div>
          {experiment && (
            <div style={{ marginTop: 14 }}>
              <p style={{ ...type.meta, margin: '0 0 6px' }}>{LAB}Your experiment: if I have a free evening, I spend it with someone. Did you do it today?</p>
              <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}><Pill on={did === true} onClick={() => setDid(true)}>Yes</Pill><Pill on={did === false} onClick={() => setDid(false)}>Not today</Pill></div>
            </div>
          )}
          <div><LinkBtn>Add a note</LinkBtn></div>
          <div><LinkBtn onClick={() => setDone(true)}>Next</LinkBtn></div>
        </div>
      )}
      <Replay id={`checkin-${design}${experiment ? '-exp' : ''}`} onClick={() => { setAnswer(null); setTags([]); setDid(null); setK(k + 1) }} />
    </div>
  )
}

/** The next review after an experiment: only numbers, never a cause. */
function ExperimentResult() {
  const [k, setK] = useState(0)
  const colour = colourOf(SOCIAL.facet)
  const didDays: Position[] = ['high', 'high', 'high'], notDays: Position[] = ['mid', 'low', 'high', 'mid']
  const col = (title: string, ps: Position[]) => (
    <div>
      <p style={{ ...type.ui, color: ink, margin: '0 0 8px' }}>{title}</p>
      <div style={{ display: 'flex', gap: 2, justifyContent: 'center' }}>{ps.map((p, i) => <DayBlob key={`${k}-${title}-${i}`} seed={`exp-${title}-${i}`} colour={colour} size={22} state={p === 'high' ? 'filled' : 'hollow'} index={i} animate />)}</div>
      <p style={{ ...type.meta, margin: '8px 0 0' }}>{ps.filter((p) => p === 'high').length} of {ps.length} Gregarious</p>
    </div>
  )
  return (
    <div key={k}>
      <p style={{ ...type.meta, margin: 0 }}>{LAB}Your experiment, Oct 26 – Nov 1</p>
      <p style={{ ...type.display4, color: ink, margin: '8px 0 0' }}>{LAB}On the 3 days you did it, 3 were Gregarious. On the 4 days you did not, 1 was.</p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 14 }}>{col('Days you did it', didDays)}{col('Days you did not', notDays)}</div>
      <p style={{ ...type.meta, margin: '12px 0 0' }}>{LAB}Keep it going, change it, or stop. A week with fewer days still counts what it has.</p>
      <Replay id="experiment-result" onClick={() => setK(k + 1)} />
    </div>
  )
}

/** The Emotional range case: a finding and the library link, no experiment offer. */
function EmotionalRange() {
  const lib = useTraitLibrary()
  const days = MONTH(ANXIETY)
  const h = headline(detectFindings(days)).headline
  return (
    <div>
      <p style={{ ...type.display4, color: ink, margin: 0 }}>{h && findingSentence(ANXIETY, h, days)}</p>
      <div style={{ marginTop: 14 }}><YourRead design="row" /></div>
      <p style={{ ...type.meta, margin: '14px 0 0' }}>{LAB}No experiment is offered for this trait.</p>
      {lib[ANXIETY.facet] && <Link href={lib[ANXIETY.facet]} style={{ ...type.ui, color: ink, textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>{LAB}Read about this trait</Link>}
    </div>
  )
}

/** Monthly: findings that held up, finished experiments, what you've learned (tap to open), a sustained direction. */
function Monthly() {
  const lib = useTraitLibrary()
  const [open, setOpen] = useState<number | null>(null)
  const learned = [
    { read: `${LAB}On People days you were mostly Gregarious. You said: That fits.`, evidence: `${LAB}10 of 11 People days were Gregarious, against none of 14 other days (Oct 5 – Nov 1).` },
    { read: `${LAB}On Time alone days your pace was mostly Measured. You said: That surprises me.`, evidence: `${LAB}10 of 11 Time alone days were Measured, against none of 14 other days.` },
  ]
  return (
    <div style={{ textAlign: 'left' }}>
      <p style={{ ...type.meta, margin: 0, textAlign: 'center' }}>{LAB}Oct 5 – Nov 1 · 4 weeks</p>
      <p style={{ ...type.ui, color: ink, margin: '14px 0 4px' }}>{LAB}Findings that held up</p>
      <p style={{ ...type.body, color: soft, margin: 0 }}>{LAB}People days and Gregarious showed up together in 3 of the last 4 weeks.</p>
      <p style={{ ...type.ui, color: ink, margin: '14px 0 4px' }}>{LAB}Finished experiments</p>
      <p style={{ ...type.body, color: soft, margin: 0 }}>{LAB + '“If I have a free evening, then I will spend it with someone.” On the 3 days you did it, 3 were Gregarious. On the 4 days you did not, 1 was.'}</p>
      <p style={{ ...type.ui, color: ink, margin: '14px 0 4px' }}>{LAB + "What you've learned"}</p>
      {learned.map((l, i) => (
        <div key={i} style={{ borderTop: `1px solid ${line}` }}>
          <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} style={{ width: '100%', textAlign: 'left', background: 'none', border: 0, padding: '10px 0', cursor: 'pointer', ...type.body, color: ink, minHeight: 44 }}>{l.read}</button>
          {open === i && <p style={{ ...type.meta, margin: '0 0 10px' }}>{l.evidence}</p>}
        </div>
      ))}
      <p style={{ ...type.ui, color: ink, margin: '14px 0 4px' }}>{LAB}Over several weeks</p>
      <p style={{ ...type.body, color: soft, margin: 0 }}>{LAB}For the last 3 weeks, your most common answer for Take-charge was Poised.</p>
      {lib[TAKE.facet] && <Link href={lib[TAKE.facet]} style={{ ...type.ui, color: ink, textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>{LAB}Read about this trait</Link>}
    </div>
  )
}

/** Tune-ups: a calm pause per trait, and what a returning person sees. */
function TuneUps() {
  const [paused, setPaused] = useState(false)
  return (
    <div style={{ textAlign: 'left' }}>
      <p style={{ ...type.ui, color: ink, margin: '0 0 4px' }}>{LAB}Social</p>
      {paused ? (
        <p style={{ ...type.body, color: soft, margin: 0 }}>{LAB}Paused. Your check-ins and what you learned stay. You can pick it up again any time.</p>
      ) : (
        <>
          <p style={{ ...type.body, color: soft, margin: 0 }}>{LAB}Got what you needed from this one?</p>
          <LinkBtn onClick={() => setPaused(true)}>{LAB}Done with this for now</LinkBtn>
        </>
      )}
      <div style={{ marginTop: 18, paddingTop: 14, borderTop: `1px solid ${line}` }}>
        <p style={{ ...type.meta, margin: '0 0 4px' }}>{LAB}Back after a while</p>
        <p style={{ ...type.body, color: ink, margin: 0 }}>{LAB}Last time, you noticed that People days and Gregarious tended to come together. You said it fits.</p>
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><Pill on>{LAB}Check in today</Pill><Pill>{LAB}Look back first</Pill></div>
      </div>
    </div>
  )
}

export default function FindingsBoard() {
  const [readR1, setReadR1] = useState<string | null>(null)
  return (
    <main style={{ minHeight: '100vh', background: '#EFEBE2', padding: '28px 16px 64px' }}>
      <DayBlobDefs />
      <div style={{ maxWidth: 1260, margin: '0 auto' }}>
        <h1 style={{ ...type.display2, color: ink, margin: '0 0 6px', textAlign: 'center' }}>Notice, learn, your read, try, check</h1>
        <p style={{ ...type.body, color: soft, margin: '0 auto 24px', maxWidth: 760, textAlign: 'center' }}>
          A seeded person tracks Social (Gregariousness) and Energized (Activity Level) with People and Time alone tags over 5 weeks, Take-charge without tags and Aesthetic with too few days. Findings come from the real engine with the tuned rule. All copy is draft.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, justifyContent: 'center', alignItems: 'flex-start' }}>
          <Frame id="checkin-a" title="Check-in A" note="Answers as soft blobs in the trait's words; the chosen one settles, the others fade back."><CheckIn design="A" /></Frame>
          <Frame id="checkin-b" title="Check-in B" note="Three calm buttons; one blob settles behind the chosen answer."><CheckIn design="B" /></Frame>
          <Frame id="checkin-exp" title="Check-in during an experiment" note="A thin ring on the trait's blob; 'Did you do it today?' is one tap and skippable."><CheckIn design="A" experiment /></Frame>
          <Frame id="opening-columns" title="Monthly finding, comparison C1" note="Two groups side by side; one blob per day; the group's main answer filled."><ReviewOpening design="columns" /></Frame>
          <Frame id="opening-rows" title="Monthly finding, comparison C2" note="Per group, one row per answer; the full mix and n."><ReviewOpening design="rows" /></Frame>
          <Frame id="no-finding" title="Weekly: no finding yet" note="What is missing, as blobs that fill; the standout reflection when there are no tags."><NoFindingYet /></Frame>
          <Frame id="read-r1" title="Your read R1" note="A row of three, then the offer."><YourRead design="row" onRead={setReadR1} />{(readR1 === 'That fits' || readR1 === 'That surprises me') && <div style={{ marginTop: 20, paddingTop: 16, borderTop: `1px solid ${line}` }}><TryOffer /></div>}</Frame>
          <Frame id="read-r2" title="Your read R2" note="Three soft rows; a blob settles on the choice."><YourRead design="stack" /></Frame>
          <Frame id="try" title="Try: the offer" note="1 to 3 vetted options (drafts shown here) or your own; one week."><TryOffer /></Frame>
          <Frame id="experiment-result" title="Experiment result" note="The next review describes it with numbers only."><ExperimentResult /></Frame>
          <Frame id="emotional" title="Emotional range case" note="A finding and the library link; no experiment."><EmotionalRange /></Frame>
          <Frame id="monthly" title="Monthly" note="What held up, finished experiments, what you've learned (tap to open)."><Monthly /></Frame>
          <Frame id="tuneups" title="Tune-ups" note="Pause without guilt; a short reminder on return."><TuneUps /></Frame>
        </div>
      </div>
    </main>
  )
}
