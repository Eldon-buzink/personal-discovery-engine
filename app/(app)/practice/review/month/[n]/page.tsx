'use client'

/**
 * A finished 4-week review (NEXT_PUBLIC_PRACTICE_DAILY): window [n] (1-based)
 * of REPORT_WINDOW_WEEKS since the practice began, once it is over. For each
 * trait: how often each answer came up, how that compares with the report's
 * result (compareStartToNowFromOptions, the same check the trait report uses)
 * and with the 4 weeks before, the week-by-week strip and the notes.
 */

import { useEffect } from 'react'
import Link from 'next/link'
import { addDays, format, startOfISOWeek } from 'date-fns'
import { computeDistribution, computeLean, parseCheckInDate, summarizeSingleWeek, weekKey } from '@/lib/known/weekSummary'
import { formatDistribution } from '@/lib/known/reportCopy'
import { compareStartToNowFromOptions, formatStartVsNow } from '@/lib/known/startVsNow'
import { selectRecentNotes } from '@/lib/known/checkInNotes'
import { checkInOptionWord } from '@/lib/known/checkInOptions'
import { markReviewSeen, monthWindow } from '@/lib/known/practiceReviews'
import { practiceName } from '@/lib/known/practiceLabel'
import { useReviewData } from '@/components/known/practice/reviewData'
import { TraitHeading, YourTraitsCard } from '@/components/known/practice/TraitVisuals'
import { RecentNotes, WeeksStrip } from '@/components/known/practice/PatternReportParts'
import TraitLibraryLink from '@/components/known/practice/TraitLibraryLink'
import { type } from '@/lib/design/type'
import { PRACTICE_INSIGHT } from '@/lib/known/practiceFlags'
import { buildInsightTraits } from '@/lib/known/reviewInsightData'
import InsightReview from '@/components/known/practice/InsightReview'

export default function FinishedMonthReview({ params }: { params: { n: string } }) {
  const n = Math.max(1, parseInt(params.n, 10) || 1)
  const { data, error } = useReviewData()
  const win = data ? monthWindow(data.traits.map((t) => t.startedAt), n) : null

  useEffect(() => { if (win?.finished) markReviewSeen(`month:${n}`) }, [win?.finished, n])

  if (!data || !win) {
    return <div className="min-h-screen bg-cream flex items-center justify-center px-6"><p className="font-sans text-meta text-muted">{error ?? 'Loading…'}</p></div>
  }

  if (PRACTICE_INSIGHT && win.finished) {
    const traits = buildInsightTraits(data.traits, data.rows, (f) => practiceName(f, data.report.words), (f) => data.report.directions.get(f) ?? null, win.start, win.end)
    return <InsightReview end={weekKey(win.end)} period="month" cacheKey={`month:${n}`} range={`${format(win.start, 'MMM d')} – ${format(win.end, 'MMM d')}`} back={{ href: '/practice/review/month', label: '4-week review' }} traits={traits} />
  }

  const from = weekKey(win.start), to = weekKey(win.end)
  const prevFrom = weekKey(addDays(win.start, -28))
  const weekStarts: Date[] = []
  for (let w = startOfISOWeek(win.start); w <= win.end; w = addDays(w, 7)) weekStarts.push(w)

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center">
      <div className="w-full max-w-md" style={{ padding: '40px 28px 48px 28px' }}>
        <Link href="/practice/review/month" className="font-sans text-meta text-muted" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>← 4-week review</Link>
        <p className="font-sans text-meta text-muted" style={{ margin: '10px 0 4px' }}>{format(win.start, 'MMM d')} – {format(win.end, 'MMM d')}</p>
        <h1 className="font-display font-normal text-display-2 text-charcoal" style={{ margin: 0 }}>Your 4 weeks</h1>

        {!win.finished ? (
          <p className="font-sans text-body text-charcoal-soft" style={{ marginTop: 14 }}>These 4 weeks are not over yet. Your review arrives on {format(addDays(win.end, 1), 'MMM d')}.</p>
        ) : data.traits.map((t) => {
          const mine = data.rows.filter((r) => r.facet_activation_id === t.activationId)
          const inWin = mine.filter((r) => r.check_in_date >= from && r.check_in_date <= to)
          const before = mine.filter((r) => r.check_in_date >= prevFrom && r.check_in_date < from)
          const report = data.report.directions.get(t.facetId) ?? null
          const prevLean = n > 1 ? computeLean(before.map((r) => r.response_option)).lean : null
          const name = practiceName(t.facetId, data.report.words)
          return (
            <section key={t.activationId} aria-label={name} style={{ marginTop: 32 }}>
              <TraitHeading facet={t.facetId} name={name} />
              <div style={{ marginTop: 10, padding: 18, borderRadius: 14, background: '#FFFFFF', border: '1px solid #E5E1D5', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <p style={{ ...type.display4, color: '#262420', margin: 0 }}>
                  {report ? formatStartVsNow(compareStartToNowFromOptions(report, inWin.map((r) => r.response_option)), t.facetId) : `${inWin.length} check-ins over these 4 weeks.`}
                </p>
                {report && <p style={{ ...type.meta, margin: 0 }}>Your report found {checkInOptionWord(t.facetId, report)}.</p>}
                <p style={{ ...type.body, color: '#56534D', margin: 0 }}>{formatDistribution(t.facetId, computeDistribution(inWin)) ?? 'No check-ins for this trait in these weeks.'}</p>
                {prevLean?.type === 'option' && (
                  <p style={{ ...type.meta, margin: 0 }}>The 4 weeks before leaned {checkInOptionWord(t.facetId, prevLean.value)}.</p>
                )}
              </div>
              <div style={{ marginTop: 12 }}>
                <WeeksStrip facetId={t.facetId} weeks={weekStarts.map((w) => summarizeSingleWeek(inWin.filter((r) => parseCheckInDate(r.check_in_date) >= w && parseCheckInDate(r.check_in_date) < addDays(w, 7)), w))} />
              </div>
              {(() => { const notes = selectRecentNotes(inWin); return notes.length ? <div style={{ marginTop: 14 }}><RecentNotes notes={notes} /></div> : null })()}
              <TraitLibraryLink facet={t.facetId} newTab={false} />
            </section>
          )
        })}

        <YourTraitsCard traits={data.traits} words={data.report.words} />
      </div>
    </div>
  )
}
