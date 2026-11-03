'use client'

// Report lab: the plain-words review (owner feedback 2026-11-03). The review
// talks only about the trait the person knows (its blob and their report
// word) and says what the period means in plain words
// (lib/known/reviewPlain.ts). Answers, tags and notes sit behind "What is
// this based on". Two directions for the week and the month:
//   1 "One blob": the trait as in the report, then the words.
//   2 "Two blobs": the same word twice; colour strength shows the level
//     (report and this week, or two groups of days in a month).
// All copy is [LAB COPY]. Lab only.

import { useState, type ReactNode } from 'react'
import { type, color } from '@/lib/design/type'
import { CLUSTER_COLOURS, type HSL } from '@/lib/known/blobColour'
import { domainOf } from '@/lib/known/traitOrder'
import { checkInOptionWord } from '@/lib/known/checkInOptions'
import { detectFindings, headline, type CheckDay, type Finding, type Tag } from '@/lib/known/findings'
import type { Position } from '@/lib/known/reviewRules'
import { MISSING_FOR_FINDING, TAG_WORD, findingSentence, heroTrait, movedLine, underMinimumLine } from '@/lib/known/reviewLoop'
import { GROUP_PHRASE, levelOf, plainFinding, plainHeadline, plainSustained, plainTagLine } from '@/lib/known/reviewPlain'
import { WordBlob } from '@/components/known/practice/WordBlob'
import { useLabFrame } from '../labFrame'
import { DoneForNow, NoticeQuestion, QuietLink, Screen, Section, SeeEveryDay, TrySmall, YourRead } from '../LoopViews'
import { ACTIVITY, ANXIOUS, DAYS, LAST_WEEK, MONTH, NOTICED, PERSON, SELF_DISC, between, weekdayOfDate, type DemoTrait } from '../scenario'


export type PlainViewId = 'week-1' | 'week-2' | 'month-1' | 'month-2' | 'month-none' | 'month-excluded'

const ink = color.ink, soft = color.body
const colourOf = (facet: string): HSL => CLUSTER_COLOURS[domainOf(facet) ?? 'Neuroticism']
const LEVEL: Record<Position, number> = { low: 0, mid: 1, high: 2 }
const week = (t: DemoTrait) => between(t.days, LAST_WEEK, LAST_WEEK + 7)
const month = (t: DemoTrait) => between(t.days, MONTH, DAYS)
const monthWeeks = (t: DemoTrait) => [0, 1, 2, 3].map((k) => between(t.days, MONTH + 7 * k, MONTH + 7 * (k + 1)))

const Headline = ({ children }: { children: ReactNode }) => <p style={{ ...type.display3, color: ink, margin: '20px 0 0' }}>{children}</p>
const Line = ({ children }: { children: ReactNode }) => <p style={{ ...type.body, color: soft, margin: '8px 0 0' }}>{children}</p>

/** Option 1: the trait as in the report. */
const OneBlob = ({ t }: { t: DemoTrait }) => (
  <div style={{ display: 'flex', justifyContent: 'center', marginTop: 8 }}><WordBlob seed={`plain-${t.facet}`} colour={colourOf(t.facet)} word={t.name} size={190} animate /></div>
)

/** Option 2: the same word twice; the colour's strength is the level. */
function TwoBlobs({ t, left, right }: { t: DemoTrait; left: { name: string; level: number }; right: { name: string; level: number } }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 8 }}>
      {[left, right].map((g, i) => (
        <WordBlob key={g.name} seed={`plain-${t.facet}-${i}`} colour={colourOf(t.facet)} word={t.name} size={150} strength={g.level / 2} index={i} animate caption={g.name} />
      ))}
    </div>
  )
}

/** "What is this based on": the days themselves, with answers, tags and notes. */
function BasedOn({ t, ds, extra }: { t: DemoTrait; ds: CheckDay[]; extra?: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ marginTop: 16 }}>
      <QuietLink expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide' : 'What is this based on'}</QuietLink>
      {open && (
        <div style={{ marginTop: 4 }}>
          {extra}
          <ul style={{ listStyle: 'none', margin: '8px 0 0', padding: 0 }}>
            {ds.map((d) => (
              <li key={d.date} style={{ padding: '8px 0', borderTop: '1px solid #E5E1D5' }}>
                <p style={{ ...type.body, color: ink, margin: 0 }}>{weekdayOfDate(d.date)}: {checkInOptionWord(t.facet, d.position)}{d.tags.length ? <span style={{ ...type.meta }}> · {d.tags.map((g) => TAG_WORD[g as Tag]).join(', ')}</span> : null}</p>
                {d.note && <p style={{ ...type.meta, margin: '2px 0 0' }}>{d.note}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function Week({ option }: { option: 1 | 2 }) {
  const traits = PERSON.map((t) => ({ ...t, days: week(t) }))
  const hero = PERSON.find((t) => t.facet === heroTrait(traits)!.facet)!
  const ds = week(hero)
  const rest = traits.filter((t) => t.days.length >= 3 && t.facet !== hero.facet)
  const under = traits.filter((t) => t.days.length < 3).length
  const [more, setMore] = useState(false)
  const tag = plainTagLine(hero.facet, ds)
  return (
    <Screen range="Oct 26 – Nov 1" title="Your week">
      <Section first>
        {option === 1 ? <OneBlob t={hero} /> : <TwoBlobs t={hero} left={{ name: 'Your report', level: LEVEL[hero.report] }} right={{ name: 'This week', level: levelOf(ds) }} />}
        <Headline>{plainHeadline(hero.facet, ds, hero.report)}</Headline>
        {tag && <Line>{tag}</Line>}
        <BasedOn t={hero} ds={ds} />
        <NoticeQuestion />
      </Section>
      {rest.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <QuietLink expanded={more} onClick={() => setMore(!more)}>{more ? 'Less' : `More (${rest.length})`}</QuietLink>
          {more && rest.map((r) => {
            const t = PERSON.find((p) => p.facet === r.facet)!
            return (
              <Section key={t.facet}>
                <h2 style={{ ...type.traitWord, color: ink, margin: 0 }}>{t.name}</h2>
                <Line>{plainHeadline(t.facet, r.days, t.report)}</Line>
                {plainTagLine(t.facet, r.days) && <Line>{plainTagLine(t.facet, r.days)}</Line>}
              </Section>
            )
          })}
        </div>
      )}
      {under > 0 && <p style={{ ...type.meta, margin: '28px 0 0' }}>{underMinimumLine(under)}</p>}
    </Screen>
  )
}

const groupDays = (f: Finding, ds: CheckDay[]) => {
  const inGroup = (d: CheckDay, g: Tag | 'others', other: Tag | 'others') => (g === 'others' ? !d.tags.includes(other as Tag) : d.tags.includes(g) && (other === 'others' || !d.tags.includes(other)))
  return [ds.filter((d) => inGroup(d, f.a, f.b)), ds.filter((d) => inGroup(d, f.b, f.a))]
}

function Month({ t, option }: { t: DemoTrait; option: 1 | 2 }) {
  const ds = month(t)
  const f = headline(detectFindings(ds)).headline
  const sustained = plainSustained(monthWeeks(t), t.report)
  const [A, B] = f ? groupDays(f, ds) : [[], []]
  return (
    <Screen range="Oct 5 – Nov 1" title="Your month">
      <Section first>
        {option === 2 && f
          ? <TwoBlobs t={t} left={{ name: GROUP_PHRASE[f.a], level: levelOf(A) }} right={{ name: GROUP_PHRASE[f.b], level: levelOf(B) }} />
          : option === 2
            ? <TwoBlobs t={t} left={{ name: 'Your report', level: LEVEL[t.report] }} right={{ name: 'This month', level: levelOf(ds) }} />
            : <OneBlob t={t} />}
        {f ? (
          <>
            <Headline>{plainFinding(t.facet, f, ds)}</Headline>
            <Line>{plainHeadline(t.facet, ds, t.report, 'month')}{sustained ? ` ${sustained}` : ''}</Line>
          </>
        ) : (
          <>
            <Headline>{plainHeadline(t.facet, ds, t.report, 'month')}</Headline>
            {sustained && <Line>{sustained}</Line>}
            <p style={{ ...type.meta, margin: '12px 0 0' }}>{MISSING_FOR_FINDING}</p>
          </>
        )}
        <BasedOn t={t} ds={ds} extra={(
          <>
            {f && <p style={{ ...type.body, color: ink, margin: '4px 0 0' }}>{findingSentence(t.facet, f)}</p>}
            <p style={{ ...type.body, color: soft, margin: '4px 0 0' }}>{movedLine(t.facet, monthWeeks(t))}</p>
            {f && <SeeEveryDay t={t} f={f} ds={ds} />}
          </>
        )} />
        {f && <YourRead />}
      </Section>
      <Section>
        {t.facet === ACTIVITY.facet && (
          <div>
            <p style={{ ...type.meta, margin: 0 }}>What you noticed</p>
            {NOTICED.filter((n) => n.text !== 'Nothing new').map((n) => <div key={n.week} style={{ marginTop: 8 }}><p style={{ ...type.body, color: ink, margin: 0 }}>{n.text}</p><p style={{ ...type.meta, margin: 0 }}>{n.week}</p></div>)}
          </div>
        )}
        <TrySmall t={t} f={f} />
        {f && <DoneForNow />}
      </Section>
    </Screen>
  )
}

export default function PlainView({ s, t, id }: { s: PlainViewId; t: number | null; id: string | null }) {
  useLabFrame(t, id)
  switch (s) {
    case 'week-1': return <Week option={1} />
    case 'week-2': return <Week option={2} />
    case 'month-1': return <Month t={ACTIVITY} option={1} />
    case 'month-2': return <Month t={ACTIVITY} option={2} />
    case 'month-none': return <Month t={SELF_DISC} option={2} />
    case 'month-excluded': return <Month t={ANXIOUS} option={2} />
  }
}
