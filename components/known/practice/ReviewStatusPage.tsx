'use client'

// A review that isn't due yet (NEXT_PUBLIC_PRACTICE_DAILY): when it arrives,
// the period running now (this week's days, or a line to the date), the way
// to check in today, and the last finished review if there is one. No
// half-made review: the feedback comes when the period is over.

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { format } from 'date-fns'
import { readSeenReviews, reviewStatuses, type ReviewTiming } from '@/lib/known/practiceReviews'
import { useReviewData } from './reviewData'
import { TimeTrack, WeekDays } from './ProgressBits'
import { YourTraitsCard } from './TraitVisuals'
import { type } from '@/lib/design/type'

const ABOUT: Record<ReviewTiming, string> = {
  week: 'Each Monday you get a short look back at the week before: how your days went for each trait, set against what your report found. It needs check-ins on 3 days of that week.',
  month: 'Every 4 weeks you get a look back at those weeks: which answers came up most for each trait, and how that compares with your report.',
  quarter: 'Every 90 days you get a look back at the whole stretch, trait by trait, and a moment to choose what to keep following.',
}

export default function ReviewStatusPage({ timing }: { timing: ReviewTiming }) {
  const { data, error } = useReviewData()
  const [seen, setSeen] = useState<Set<string>>(new Set())
  useEffect(() => { setSeen(readSeenReviews()) }, [])

  if (!data) {
    return <div className="min-h-screen bg-cream flex items-center justify-center px-6"><p className="font-sans text-meta text-muted">{error ?? 'Loading…'}</p></div>
  }
  const status = reviewStatuses(data.traits.map((t) => t.startedAt), data.rows.map((r) => r.check_in_date)).find((s) => s.timing === timing)!
  const thisWeek = data.rows.map((r) => r.check_in_date).filter((d) => d >= format(status.current.start, 'yyyy-MM-dd'))

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center">
      <div className="w-full max-w-md" style={{ padding: '40px 28px 48px 28px' }}>
        <Link href="/practice" className="font-sans text-meta text-muted" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>← Your practice</Link>
        <h1 className="font-display font-normal text-display-2 text-charcoal" style={{ margin: '10px 0 8px' }}>{status.title}</h1>
        <p style={{ ...type.body, color: '#56534D', margin: 0 }}>{ABOUT[timing]}</p>

        <div style={{ marginTop: 20, padding: 18, borderRadius: 16, background: '#FFFFFF', border: '1px solid #E5E1D5' }}>
          <p style={{ ...type.meta, margin: '0 0 4px' }}>Next review</p>
          <p style={{ ...type.display4, color: '#262420', margin: '0 0 14px' }}>{status.line}</p>
          {timing === 'week' ? (
            <WeekDays checkInDates={thisWeek} />
          ) : (
            <>
              <TimeTrack start={status.current.start} end={status.nextOn} />
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ ...type.meta }}>{format(status.current.start, 'MMM d')}</span>
                <span style={{ ...type.meta }}>{format(status.nextOn, 'MMM d')}</span>
              </div>
            </>
          )}
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #E5E1D5' }}>
            {data.checkedInToday ? (
              <p style={{ ...type.body, color: '#56534D', margin: 0 }}>You checked in today. Every day you check in shapes your next review.</p>
            ) : (
              <>
                <p style={{ ...type.body, color: '#56534D', margin: '0 0 12px' }}>Every day you check in shapes your next review.</p>
                <Link href="/practice/checkin" className="font-sans font-medium" style={{ ...type.ui, display: 'block', textAlign: 'center', padding: 13, minHeight: 44, boxSizing: 'border-box', borderRadius: 8, background: '#262420', color: '#F7F4ED' }}>
                  Check in for today
                </Link>
              </>
            )}
          </div>
        </div>

        {status.latest && (
          <Link href={status.latest.href} style={{ marginTop: 14, padding: '14px 16px', borderRadius: 14, border: '1px solid #DAD3C3', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <span>
              <span style={{ ...type.meta, display: 'flex', alignItems: 'center', gap: 6 }}>
                {!seen.has(status.latest.key) && <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#D85A30' }} aria-label="New" />}
                Your last review
              </span>
              <span style={{ ...type.ui, color: '#262420', display: 'block', marginTop: 2 }}>{status.latest.label}</span>
            </span>
            <span aria-hidden="true" className="font-sans text-muted" style={{ fontSize: 16 }}>→</span>
          </Link>
        )}

        <YourTraitsCard traits={data.traits} words={data.report.words} />
      </div>
    </div>
  )
}
