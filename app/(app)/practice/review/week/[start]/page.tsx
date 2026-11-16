'use client'

/**
 * A finished weekly review (NEXT_PUBLIC_PRACTICE_DAILY): the ISO week starting
 * on [start] (yyyy-MM-dd, a Monday), once it is over and had check-ins on
 * WEEKLY_CHECKIN_FLOOR days. For each trait: how the days leaned, against
 * the report and the week before, the week grid and that week's notes.
 * Opening it marks it seen (the dot on the account icon).
 */

import { useEffect } from 'react'
import Link from 'next/link'
import { addDays, format, isMonday, isValid, startOfDay, subWeeks } from 'date-fns'
import { parseCheckInDate, weekKey } from '@/lib/known/weekSummary'
import { WEEKLY_CHECKIN_FLOOR } from '@/lib/known/practiceConfig'
import { markReviewSeen } from '@/lib/known/practiceReviews'
import { weekProgressLine } from '@/lib/known/reviewCopy'
import { practiceName } from '@/lib/known/practiceLabel'
import { useReviewData } from '@/components/known/practice/reviewData'
import { TraitHeading, WeekGrid, YourTraitsCard } from '@/components/known/practice/TraitVisuals'
import { WeekDays } from '@/components/known/practice/ProgressBits'
import TraitLibraryLink from '@/components/known/practice/TraitLibraryLink'
import { type } from '@/lib/design/type'
import { PRACTICE_INSIGHT } from '@/lib/known/practiceFlags'
import { buildInsightTraits } from '@/lib/known/reviewInsightData'
import InsightReview from '@/components/known/practice/InsightReview'

export default function FinishedWeekReview({ params }: { params: { start: string } }) {
  const { data, error } = useReviewData()
  const weekStart = parseCheckInDate(params.start)
  const weekEnd = addDays(weekStart, 6)
  const inWeek = (d: string) => d >= params.start && d <= weekKey(weekEnd) && d.length === 10
  const days = data ? new Set(data.rows.filter((r) => inWeek(r.check_in_date)).map((r) => r.check_in_date)) : new Set<string>()
  const over = startOfDay(new Date()) > weekEnd
  const valid = isValid(weekStart) && isMonday(weekStart)
  const ready = valid && over && days.size >= WEEKLY_CHECKIN_FLOOR

  useEffect(() => { if (data && ready) markReviewSeen(`week:${params.start}`) }, [data, ready, params.start])

  if (!data) {
    return <div className="min-h-screen bg-cream flex items-center justify-center px-6"><p className="font-sans text-meta text-muted">{error ?? 'Loading…'}</p></div>
  }

  const range = valid ? `${format(weekStart, 'MMM d')} – ${format(weekEnd, 'MMM d')}` : ''

  if (PRACTICE_INSIGHT && ready) {
    const traits = buildInsightTraits(data.traits, data.rows, (f) => practiceName(f, data.report.words), (f) => data.report.directions.get(f) ?? null, weekStart, weekEnd)
    return <InsightReview end={weekKey(weekEnd)} period="week" cacheKey={`week:${params.start}`} range={range} back={{ href: '/practice/review/week', label: 'Weekly review' }} traits={traits} />
  }
  const previousStart = subWeeks(weekStart, 1)

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center">
      <div className="w-full max-w-md" style={{ padding: '40px 28px 48px 28px' }}>
        <Link href="/practice/review/week" className="font-sans text-meta text-muted" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>← Weekly review</Link>
        <p className="font-sans text-meta text-muted" style={{ margin: '10px 0 4px' }}>{range}</p>
        <h1 className="font-display font-normal text-display-2 text-charcoal" style={{ margin: 0 }}>Your week</h1>

        {!ready ? (
          <p className="font-sans text-body text-charcoal-soft" style={{ marginTop: 14 }}>
            {!valid ? 'This week could not be found.' : !over ? 'This week is not over yet. Your review arrives on Monday.' : `There is no review for this week. It needs check-ins on ${WEEKLY_CHECKIN_FLOOR} days.`}
          </p>
        ) : (
          <>
            <div style={{ marginTop: 14, padding: '14px 16px', borderRadius: 12, background: '#FFFFFF', border: '1px solid #E5E1D5' }}>
              <p style={{ ...type.body, color: '#56534D', margin: '0 0 10px' }}>You checked in on {days.size} days. Here is how each trait went.</p>
              <WeekDays checkInDates={Array.from(days)} now={weekStart} markToday={false} />
            </div>

            {data.traits.map((t) => {
              const mine = data.rows.filter((r) => r.facet_activation_id === t.activationId)
              const week = mine.filter((r) => inWeek(r.check_in_date))
              const prev = mine.filter((r) => r.check_in_date >= weekKey(previousStart) && r.check_in_date < params.start)
              const name = practiceName(t.facetId, data.report.words)
              return (
                <section key={t.activationId} aria-label={name} style={{ marginTop: 32 }}>
                  <TraitHeading facet={t.facetId} name={name} />
                  <div style={{ marginTop: 10, padding: 18, borderRadius: 14, background: '#FFFFFF', border: '1px solid #E5E1D5' }}>
                    <p style={{ ...type.display4, color: '#262420', margin: '0 0 14px' }}>
                      {weekProgressLine(t.facetId, week.map((r) => r.response_option), data.report.directions.get(t.facetId) ?? null, prev.map((r) => r.response_option))}
                    </p>
                    <WeekGrid facetId={t.facetId} week={week} weekStart={weekStart} />
                    {week.filter((c) => c.note).map((c) => (
                      <p key={c.check_in_date} style={{ ...type.body, color: '#56534D', margin: '14px 0 0', paddingTop: 12, borderTop: '1px solid #E5E1D5' }}>
                        <span style={{ ...type.meta, display: 'block' }}>{format(parseCheckInDate(c.check_in_date), 'EEEE')}</span>
                        {c.note}
                      </p>
                    ))}
                  </div>
                  <TraitLibraryLink facet={t.facetId} newTab={false} />
                </section>
              )
            })}
          </>
        )}

        <YourTraitsCard traits={data.traits} words={data.report.words} />
      </div>
    </div>
  )
}
