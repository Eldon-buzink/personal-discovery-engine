'use client'

/**
 * The review as insight (NEXT_PUBLIC_PRACTICE_INSIGHT): the design from the
 * review lab (app/report/lab/loop/insight), on real check-ins. Like the
 * report: every trait you track as a blob. Nothing selected: one insight
 * across all of them, what to carry into next week, and a card per trait.
 * Tap a trait: its own insight, what else stood out, and what it is based on.
 *
 * Check-ins only for now (owner, 2026-11-16): no day tags, no weekly
 * question, no Try or Keep cards. Claude words the insight from the facts
 * the code found (counts and trait words, never notes); without a reply the
 * plain fact lines show instead. Research notes show only once verified.
 */

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { type, color } from '@/lib/design/type'
import { CLUSTER_COLOURS, distinctColours, hslCss, type HSL } from '@/lib/known/blobColour'
import { domainOf } from '@/lib/known/traitOrder'
import { getCheckInPrompt } from '@/lib/known/checkInOptions'
import type { CheckDay } from '@/lib/known/findings'
import { counts, mostCommon, type Position } from '@/lib/known/reviewRules'
import { experimentsAllowed } from '@/lib/known/experimentLibrary'
import { answerLine, endDaysLine, endsToTell, everyWeekLine, summaryLines, traitCards, whereLine, REVIEW_MIN_DAYS, type TraitPeriod } from '@/lib/known/reviewInsight'
import { allFacts, namesOf, traitFactLines, type InsightTrait } from '@/lib/known/reviewInsightData'
import { factLine } from '@/lib/known/reviewFacts'
import type { Insight, WriterInput } from '@/lib/known/reviewWriter'
import { writeReviewInsight } from '@/app/actions/writeReviewInsight'
import { saveNotice } from '@/lib/known/reviewNotice'
import { BlobCluster } from '@/components/known/report/BlobCluster'
import { DayBlob, DayBlobDefs } from '@/components/known/practice/DayBlob'
import TraitLibraryLink from '@/components/known/practice/TraitLibraryLink'
import { directionalAccent } from '@/lib/known/practiceTokens'

const ink = color.ink, soft = color.body, line = '#E5E1D5'
const ORDER: Position[] = ['low', 'mid', 'high']
const tint = ([h, sat]: HSL) => `hsl(${h},${Math.min(sat, 40)}%,95%)`
const enter = (delay = 0) => ({ animation: 'fadeIn var(--dur-enter) var(--ease) both', animationDelay: `${delay}ms` })
const PILL = { ...type.ui, minHeight: 44, padding: '0 16px', borderRadius: 999, border: `1px solid ${line}`, background: '#FFFFFF', color: ink, cursor: 'pointer' } as const

// ── The written insight: asked once per review and trait, kept in this browser ──

function useInsight(cacheKey: string, input: WriterInput | null): { insight: Insight | null; loading: boolean } {
  const [insight, setInsight] = useState<Insight | null>(null)
  const [loading, setLoading] = useState(!!input)
  const inputJson = input ? JSON.stringify(input) : ''
  useEffect(() => {
    if (!inputJson) { setLoading(false); return }
    // The facts are part of the key, so new check-ins ask again.
    const k = `bearing_review_insight:${cacheKey}:${hash(inputJson)}`
    try {
      const saved = localStorage.getItem(k)
      if (saved) { setInsight(JSON.parse(saved)); setLoading(false); return }
    } catch {}
    let live = true
    setLoading(true)
    writeReviewInsight(JSON.parse(inputJson) as WriterInput)
      .then((r) => {
        if (!live) return
        setInsight(r)
        if (r) { try { localStorage.setItem(k, JSON.stringify(r)) } catch {} }
      })
      .catch(() => { if (live) setInsight(null) })
      .finally(() => { if (live) setLoading(false) })
    return () => { live = false }
  }, [cacheKey, inputJson])
  return { insight, loading }
}

function hash(s: string): string {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

// ── Pieces ────────────────────────────────────────────────────────────────────

const Body = ({ children, quiet }: { children: ReactNode; quiet?: boolean }) => <p style={{ ...type.body, color: quiet ? soft : ink, margin: '12px 0 0' }}>{children}</p>

/** The insight, large, in the trait's colour (white for the summary). */
function InsightHero({ insight, loading, fallback, based, colour }: { insight: Insight | null; loading: boolean; fallback: string; based: string; colour: HSL | null }) {
  return (
    <section aria-busy={loading} style={{ marginTop: 20, padding: '24px 20px 20px', borderRadius: 20, background: colour ? tint(colour) : '#FFFFFF', border: colour ? 0 : `1px solid ${line}` }}>
      {loading ? (
        <p style={{ ...type.body, color: soft, margin: 0 }}>Reading your check-ins…</p>
      ) : (
        <div style={enter()}>
          <p style={{ ...type.display3, color: ink, margin: 0 }}>{insight?.headline ?? fallback}</p>
          {insight && <p style={{ ...type.body, color: ink, margin: '12px 0 0' }}>{insight.body}</p>}
        </div>
      )}
      <p style={{ ...type.meta, margin: '14px 0 0' }}>{based}</p>
    </section>
  )
}

/** What to carry into the next period: one thing to notice, and (when allowed) one small thing to try. */
function NextPeriod({ insight, period }: { insight: Insight | null; period: 'week' | 'month' }) {
  if (!insight) return null
  return (
    <section style={{ ...enter(100), marginTop: 12, padding: '18px 20px', borderRadius: 20, background: '#FFFFFF', border: `1px solid ${line}` }}>
      <h3 style={{ ...type.display4, color: ink, margin: 0 }}>{period === 'week' ? 'For next week' : 'For the next 4 weeks'}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: '64px 1fr', gap: '10px 12px', marginTop: 12 }}>
        <span style={{ ...type.ui, color: soft }}>Notice</span><span style={{ ...type.body, color: ink }}>{insight.notice}</span>
        {insight.suggestion && <><span style={{ ...type.ui, color: soft }}>Try</span><span style={{ ...type.body, color: ink }}>{insight.suggestion}</span></>}
      </div>
    </section>
  )
}

/** The other facts, smaller: each its own line. */
function AlsoFacts({ lines, colour }: { lines: string[]; colour: HSL }) {
  if (!lines.length) return null
  return (
    <section style={{ marginTop: 32 }}>
      <h3 style={{ ...type.ui, color: soft, margin: 0 }}>What else stood out</h3>
      <ul style={{ listStyle: 'none', margin: '10px 0 0', padding: 0, display: 'grid', gap: 12 }}>
        {lines.map((l) => (
          <li key={l} style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
            <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 999, background: hslCss(colour), flexShrink: 0, transform: 'translateY(-1px)' }} />
            <span style={{ ...type.body, color: ink }}>{l}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** How often each answer came up, as in the check-in. */
function AnswerRows({ facet, report, ds }: { facet: string; report: Position | null; ds: CheckDay[] }) {
  const c = counts(ds)
  const top = mostCommon(ds)
  const labels = getCheckInPrompt(facet).options.map((o) => o.label)
  return (
    <div role="list" aria-label="Your answers" style={{ display: 'grid', gap: 8, marginTop: 20 }}>
      {ORDER.map((p, i) => (
        <div role="listitem" key={p} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 12, border: `1.5px solid ${p === top ? directionalAccent : '#DAD3C3'}`, background: p === top ? '#FBEEE8' : '#FFFFFF' }}>
          <span style={{ flex: 1 }}>
            <span style={{ ...type.body, color: ink, display: 'block' }}>{labels[i]}</span>
            {p === report && <span style={{ ...type.meta }}>Your report</span>}
          </span>
          <span style={{ ...type.ui, color: c[p] ? ink : '#B9B5AB', whiteSpace: 'nowrap' }}>{c[p]} {c[p] === 1 ? 'day' : 'days'}</span>
        </div>
      ))}
    </div>
  )
}

/** Everything the insight is based on, closed by default. */
function BasedOn({ t, period }: { t: InsightTrait; period: 'week' | 'month' }) {
  const [open, setOpen] = useState(false)
  const every = period === 'month' ? everyWeekLine(t.weeks4, t.report) : null
  const notes = t.days.filter((d) => d.note)
  return (
    <section style={{ marginTop: 28, borderTop: `1px solid ${line}` }}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
        style={{ ...type.ui, color: ink, background: 'none', border: 0, padding: 0, minHeight: 48, cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3 }}>
        {open ? 'Hide what this is based on' : 'What this is based on'}
      </button>
      {open && (
        <div>
          <AnswerRows facet={t.facet} report={t.report} ds={t.days} />
          <Body>{whereLine(t.facet, t.days, t.report, period)}{every ? ` ${every}` : ''}</Body>
          {endsToTell(t.days).map((p) => <Body key={p} quiet>{endDaysLine(t.facet, t.days, p)}</Body>)}
          {notes.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <p style={{ ...type.meta, margin: 0 }}>Your notes</p>
              {notes.map((d) => (
                <p key={d.date} style={{ ...type.body, color: soft, margin: '8px 0 0' }}>{d.note}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}

// ── One trait ─────────────────────────────────────────────────────────────────

function TraitReview({ t, all, period, cacheKey, end, colour }: { t: InsightTrait; all: InsightTrait[]; period: 'week' | 'month'; cacheKey: string; end: string; colour: HSL }) {
  const where = whereLine(t.facet, t.days, t.report, period)
  const lines = traitFactLines(t, all)
  const facts = [where, ...lines].filter((x): x is string => !!x)
  const input: WriterInput = {
    period, trait: t.name, reportLine: t.report ? answerLine(t.facet, t.report) : null,
    facts, notes: [], noticed: [], research: null, suggest: period === 'week' && experimentsAllowed(t.facet),
  }
  const { insight, loading } = useInsight(`${cacheKey}:${t.facet}`, input)
  const shown = insight
  // The Notice becomes this trait's line on the practice home (lib/known/reviewNotice.ts).
  useEffect(() => { if (insight?.notice) saveNotice(t.facet, insight.notice, end) }, [insight, t.facet, end])
  return (
    <>
      <h2 style={{ ...type.traitWord, color: ink, margin: '20px 0 0', textAlign: 'center' }}>{t.name}</h2>
      <InsightHero insight={shown} loading={loading} fallback={lines[0] ?? where ?? ''} based={`Based on ${t.days.length} check-ins${period === 'week' ? ', and the weeks before' : ''}.`} colour={colour} />
      <NextPeriod insight={shown} period={period} />
      <AlsoFacts lines={(shown ? lines : lines.slice(1)).slice(0, 3)} colour={colour} />
      <BasedOn t={t} period={period} />
      <TraitLibraryLink facet={t.facet} newTab={false} />
    </>
  )
}

// ── The review ────────────────────────────────────────────────────────────────

export default function InsightReview({ period, cacheKey, end, range, back, traits }: {
  period: 'week' | 'month'
  /** The review's last day (yyyy-MM-dd): a newer review's Notice replaces an older one on the practice home. */
  end: string
  /** Which review this is (the week's Monday, or the 4-week window), for keeping the written insight. */
  cacheKey: string
  range: string
  back: { href: string; label: string }
  traits: InsightTrait[]
}) {
  const colours = distinctColours(traits.map((t) => ({ facet: t.facet, base: CLUSTER_COLOURS[domainOf(t.facet) ?? 'Neuroticism'] })))
  const colourOf = (facet: string): HSL => colours.get(facet) ?? CLUSTER_COLOURS[domainOf(facet) ?? 'Neuroticism']
  const [selected, setSelected] = useState<string | null>(null)
  const [order, setOrder] = useState(() => traits.map((t) => t.facet))
  const select = (facet: string) => { setSelected(facet); setOrder((o) => [facet, ...o.filter((f) => f !== facet)]) }

  const ready = traits.filter((t) => t.days.length >= REVIEW_MIN_DAYS)
  const periods: TraitPeriod[] = traits.map((t) => ({ facet: t.facet, name: t.name, report: t.report, days: t.days }))
  const sum = summaryLines(periods, period, period === 'week' ? 7 : 28)
  const crossFacts = allFacts(traits).slice(0, 4).map((f) => factLine(f, namesOf(traits)))
  const summaryInput: WriterInput | null = ready.length ? {
    period, trait: 'all the traits they track, together', reportLine: null,
    facts: [sum.lead, ...sum.lines, ...crossFacts], notes: [], noticed: [], research: null, suggest: period === 'week',
  } : null
  const summary = useInsight(`${cacheKey}:summary`, summaryInput)

  const items = order.map((f) => traits.find((t) => t.facet === f)!).map((t) => ({ facet: t.facet, word: t.name, strength: 2, ready: t.days.length >= REVIEW_MIN_DAYS }))
  const chosen = selected ? traits.find((t) => t.facet === selected) ?? null : null

  return (
    <main style={{ minHeight: '100vh', background: color.bg, padding: '20px 16px 64px' }}>
      <DayBlobDefs />
      <div style={{ maxWidth: 560, margin: '0 auto' }}>
        <Link href={back.href} style={{ ...type.meta, display: 'inline-flex', alignItems: 'center', minHeight: 44, textDecoration: 'none' }}>← {back.label}</Link>
        <div style={{ textAlign: 'center' }}>
          <p style={{ ...type.meta, margin: '8px 0 0' }}>{range}</p>
          <h1 style={{ ...type.display2, color: ink, margin: '2px 0 0' }}>{period === 'week' ? 'Your week in short' : 'Your 4 weeks in short'}</h1>
          <div style={{ height: 52, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {chosen && <button type="button" onClick={() => setSelected(null)} style={PILL}>← Back to the summary</button>}
          </div>
          <div style={{ maxWidth: 520, margin: '0 auto' }}>
            <BlobCluster traits={items} hueOf={(t) => colourOf(t.facet)} onSelect={select} overview={!chosen} opacityOf={(t) => (t.ready ? 1 : 0.35)} satellites="breathe" labelsInside readability="light" />
          </div>
        </div>

        {chosen ? (
          chosen.days.length < REVIEW_MIN_DAYS ? (
            <div style={{ textAlign: 'center', marginTop: 20 }}>
              <h2 style={{ ...type.traitWord, color: ink, margin: 0 }}>{chosen.name}</h2>
              <Body quiet>{chosen.days.length} {chosen.days.length === 1 ? 'check-in' : 'check-ins'} {period === 'week' ? 'this week' : 'this month'}. A review needs {REVIEW_MIN_DAYS}. It will be in the next one.</Body>
            </div>
          ) : (
            <TraitReview key={chosen.facet} t={chosen} all={traits} period={period} cacheKey={cacheKey} end={end} colour={colourOf(chosen.facet)} />
          )
        ) : (
          <div style={{ marginTop: 12 }}>
            <InsightHero insight={summary.insight} loading={summary.loading} fallback={sum.lead} based={`${sum.lines[0]} Across ${ready.length} ${ready.length === 1 ? 'trait' : 'traits'}.`} colour={null} />
            <NextPeriod insight={summary.insight} period={period} />
            <h3 style={{ ...type.ui, color: soft, margin: '32px 0 0' }}>Your traits</h3>
            <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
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
          </div>
        )}
      </div>
    </main>
  )
}
