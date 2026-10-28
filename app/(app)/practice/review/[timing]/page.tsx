'use client'

/**
 * One review per timing across every trait a person follows
 * (NEXT_PUBLIC_PRACTICE_DAILY): /practice/review/week and
 * /practice/review/month. The review splits by trait inside, with the same
 * numbers each trait's own report uses (computeWeeklyInsight,
 * computeRecentWeeksReport). Before it is ready it says how far off it is
 * and shows what there is so far. The quarter has its own page
 * (/practice/quarterly), which already covers every trait.
 */

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { createClient } from '@/lib/supabase/client'
import { activeActivations, fetchPracticeData } from '@/lib/known/practiceData'
import { computeWeeklyInsight, type WeeklyInsightResult } from '@/lib/known/weeklyInsight'
import { computeRecentWeeksReport, type RecentWeeksReportResult } from '@/lib/known/recentWeeksReport'
import { computeDistribution, scopeToCurrentPeriod } from '@/lib/known/weekSummary'
import { formatDistribution, formatWeekHeadline } from '@/lib/known/reportCopy'
import { selectRecentNotes, type CheckInNote } from '@/lib/known/checkInNotes'
import { reviewStatuses, type ReviewStatus } from '@/lib/known/practiceReviews'
import { practiceName, readReportTraits } from '@/lib/known/practiceLabel'
import { PRACTICE_DAILY } from '@/lib/known/practiceFlags'
import { WindowCard, WeeksStrip, RecentNotes, weekRangeLabel } from '@/components/known/practice/PatternReportParts'
import TraitLibraryLink from '@/components/known/practice/TraitLibraryLink'

interface TraitReview { activationId: string; facetId: string; weekly: WeeklyInsightResult; recent: RecentWeeksReportResult; notes: CheckInNote[] }

export default function ReviewPage({ params }: { params: { timing: string } }) {
  const router = useRouter()
  const timing = params.timing === 'month' ? 'month' : 'week'
  const [traits, setTraits] = useState<TraitReview[] | null>(null)
  const [status, setStatus] = useState<ReviewStatus | null>(null)
  const [words, setWords] = useState<Map<string, string>>(new Map())
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!PRACTICE_DAILY) { router.replace('/practice'); return }
    if (params.timing === 'quarter') { router.replace('/practice/quarterly'); return }
    setWords(readReportTraits().words)
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { router.push('/'); return }
      try {
        const active = activeActivations(await fetchPracticeData(supabase, user.id))
        if (active.length === 0) { router.push('/practice'); return }
        const { data, error: e } = await supabase
          .from('check_ins')
          .select('facet_activation_id, check_in_date, response_option, note')
          .eq('user_id', user.id)
          .in('facet_activation_id', active.map((a) => a.id))
        if (e) throw new Error(e.message)
        const rows = (data ?? []) as { facet_activation_id: string; check_in_date: string; response_option: string; note: string | null }[]
        const starts = active.map((a) => a.facet_activation_periods.find((p) => p.ended_at === null)!.started_at)
        setStatus(reviewStatuses(starts, rows.map((r) => r.check_in_date)).find((s) => s.timing === timing)!)
        setTraits(active.map((a, i) => {
          const checkIns = rows.filter((r) => r.facet_activation_id === a.id)
          return {
            activationId: a.id,
            facetId: a.facet_id,
            weekly: computeWeeklyInsight(checkIns, starts[i]),
            recent: computeRecentWeeksReport(checkIns, starts[i]),
            notes: selectRecentNotes(scopeToCurrentPeriod(checkIns, starts[i])),
          }
        }))
      } catch (err) {
        console.error('[Review] load error:', err)
        setError('Your review could not load. Try again in a moment.')
      }
    })
  }, [params.timing, router, timing])

  if (!traits || !status) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center px-6">
        <p className="font-sans text-meta text-muted">{error ?? 'Loading…'}</p>
      </div>
    )
  }

  const range = timing === 'week'
    ? weekRangeLabel(traits[0].weekly.weekStart)
    : `${format(traits[0].recent.window.start, 'MMM d')} – ${format(traits[0].recent.window.end, 'MMM d')}`

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center">
      <div className="w-full max-w-md" style={{ padding: '40px 28px 48px 28px' }}>
        <Link href="/practice" className="font-sans text-meta text-muted" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>← Your practice</Link>
        <p className="font-sans text-meta text-muted" style={{ margin: '10px 0 4px' }}>{range}</p>
        <h1 className="font-display font-normal text-display-2 text-charcoal" style={{ margin: 0 }}>{status.title}</h1>
        {!status.ready && (
          <p className="font-sans text-body text-charcoal-soft" style={{ margin: '12px 0 0', padding: '12px 16px', borderRadius: 12, background: '#EFEBDF' }}>
            Not ready yet. {status.line} Here is what you have so far.
          </p>
        )}

        {traits.map((t) => (
          <section key={t.activationId} aria-labelledby={`r-${t.activationId}`} style={{ marginTop: 32 }}>
            <h2 id={`r-${t.activationId}`} className="font-trait italic font-semibold text-charcoal" style={{ fontSize: 26, lineHeight: 1.2, margin: 0 }}>
              {practiceName(t.facetId, words)}
            </h2>
            <TraitLibraryLink facet={t.facetId} />
            <div style={{ marginTop: 10 }}>
              {timing === 'week' ? (
                <div style={{ padding: 18, borderRadius: 14, background: '#FFFFFF', border: '1px solid #E5E1D5' }}>
                  <p className="font-display font-normal text-display-4 text-charcoal" style={{ margin: 0 }}>{formatWeekHeadline(t.facetId, t.weekly)}</p>
                </div>
              ) : (
                <>
                  <WindowCard
                    distributionLine={formatDistribution(t.facetId, computeDistribution(t.recent.checkIns))}
                    checkInCount={t.recent.checkInCount}
                    comparisonLine={null}
                  />
                  <WeeksStrip facetId={t.facetId} weeks={t.recent.weeks} />
                  {t.notes.length > 0 && <div style={{ marginTop: 16 }}><RecentNotes notes={t.notes} /></div>}
                </>
              )}
            </div>
            <Link href={`/practice/${t.activationId}/report`} className="font-sans text-meta text-muted" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, textDecoration: 'underline' }}>
              Everything for this trait
            </Link>
          </section>
        ))}

        <p className="font-sans text-body text-charcoal-soft" style={{ textAlign: 'center', margin: '36px 0 4px' }}>No score. No verdict. Just what you noticed.</p>
        <p className="font-sans text-meta text-muted" style={{ textAlign: 'center', margin: 0 }}>
          Still the right traits? You can <Link href="/practice/manage" style={{ textDecoration: 'underline' }}>change them</Link> at any time.
        </p>
      </div>
    </div>
  )
}
