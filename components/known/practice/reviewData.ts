'use client'

// What every review page needs (NEXT_PUBLIC_PRACTICE_DAILY): the traits a
// person follows, all their check-ins (with notes), and the trait words and
// directions from the report saved in this browser.

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { activeActivations, fetchPracticeData } from '@/lib/known/practiceData'
import { readReportTraits, type ReportTraits } from '@/lib/known/practiceLabel'
import { PRACTICE_DAILY } from '@/lib/known/practiceFlags'

export interface ReviewTrait { activationId: string; facetId: string; startedAt: string }
export interface ReviewRow { facet_activation_id: string; check_in_date: string; response_option: string; note: string | null }
export interface ReviewData { traits: ReviewTrait[]; rows: ReviewRow[]; report: ReportTraits; checkedInToday: boolean }

export function useReviewData(): { data: ReviewData | null; error: string | null } {
  const router = useRouter()
  const [data, setData] = useState<ReviewData | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (!PRACTICE_DAILY) { router.replace('/practice'); return }
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { router.push('/'); return }
      try {
        const active = activeActivations(await fetchPracticeData(supabase, user.id))
        if (active.length === 0) { router.push('/practice'); return }
        const { data: rows, error: e } = await supabase
          .from('check_ins')
          .select('facet_activation_id, check_in_date, response_option, note')
          .eq('user_id', user.id)
          .in('facet_activation_id', active.map((a) => a.id))
        if (e) throw new Error(e.message)
        const today = new Date().toLocaleDateString('en-CA')
        const list = (rows ?? []) as ReviewRow[]
        setData({
          traits: active.map((a) => ({ activationId: a.id, facetId: a.facet_id, startedAt: a.facet_activation_periods.find((p) => p.ended_at === null)!.started_at })),
          rows: list,
          report: readReportTraits(),
          checkedInToday: list.some((r) => r.check_in_date === today),
        })
      } catch (err) {
        console.error('[Review] load error:', err)
        setError('Your review could not load. Try again in a moment.')
      }
    })
  }, [router])
  return { data, error }
}
