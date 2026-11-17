'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { format, startOfDay, startOfISOWeek, subWeeks } from 'date-fns'
import { weekKey } from '@/lib/known/weekSummary'
import { readSeenReviews, reviewStatuses } from '@/lib/known/practiceReviews'
import { affirmationIndex } from '@/lib/known/affirmations'
import { ACTIVE_FACET_CAP } from '@/lib/known/practiceConfig'
import AffirmationCard from '@/components/known/practice/AffirmationCard'
import TraitLibraryLink from '@/components/known/practice/TraitLibraryLink'
import { TimeTrack, WeekDays } from '@/components/known/practice/ProgressBits'
import { SmallBlob } from '@/components/known/practice/TraitVisuals'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { FACET_DESCRIPTIONS } from '@/lib/known/scoring'
import { orderByStrength } from '@/lib/known/traitOrder'
import { listWords, practiceName, readReportTraits, traitEndsLine } from '@/lib/known/practiceLabel'

// Set on the first visit in this browser; after that the home greets
// ("Welcome back") instead of explaining (NEXT_PUBLIC_PRACTICE_DAILY).
const PRACTICE_SEEN_KEY = 'bearing_practice_seen'
import { MINI_ASSESSMENT_BAND_COPY, type MiniAssessmentBand, type MiniAssessmentFacet } from '@/lib/known/miniAssessmentScoring'
import PracticeHomeCard from '@/components/known/practice/PracticeHomeCard'
import { PRACTICE_DAILY, PRACTICE_INSIGHT } from '@/lib/known/practiceFlags'
import { type } from '@/lib/design/type'
import type { FinishedReview } from '@/lib/known/practiceReviews'
import { activateFacet } from '@/lib/known/facetActivationClient'
import {
  fetchPracticeData,
  fetchTodayCheckedInActivationIds,
  fetchWeeklyInsights,
  fetchStages,
  activeActivations,
  candidateFacetIds,
  showsDirectionalBadge,
  type PracticeData,
} from '@/lib/known/practiceData'
import { formatWeeklyProgress, type WeeklyInsightResult } from '@/lib/known/weeklyInsight'
import { formatStageCompact, type StageResult } from '@/lib/known/practiceStage'
import { isLowEngagement } from '@/lib/known/engagement'
import { practicePurposeCopy } from '@/lib/known/practicePurpose'

// Card copy for a directional active pattern used to be the same static
// FACET_DESCRIPTIONS line every user with that facet sees, regardless of
// their actual answers ("Your responses showed a clear signal..." — true
// for nobody in particular). Review feedback: show the real per-user band
// read instead, wherever a claimed mini-assessment attempt exists for it.
async function fetchDirectionalBandCopy(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  facetIds: string[]
): Promise<Map<string, string>> {
  if (facetIds.length === 0) return new Map()
  const { data, error } = await supabase
    .from('mini_assessment_results')
    .select('facet_id, band, created_at')
    .eq('claimed_by', userId)
    .in('facet_id', facetIds)
    .order('created_at', { ascending: false })

  if (error || !data) return new Map()

  const copyByFacet = new Map<string, string>()
  for (const row of data as { facet_id: string; band: MiniAssessmentBand }[]) {
    // Most-recent-first order, first write per facet wins — same
    // most-recent-attempt convention as fetchClaimedMiniAssessmentResult.
    if (copyByFacet.has(row.facet_id)) continue
    const bandCopy = MINI_ASSESSMENT_BAND_COPY[row.facet_id as MiniAssessmentFacet]?.[row.band]
    if (bandCopy) copyByFacet.set(row.facet_id, bandCopy)
  }
  return copyByFacet
}

// How many not-yet-active traits to list before "Show all".
const CANDIDATES_SHOWN = 5

const NOTICE_COPY: Record<string, string> = {
  'already-active': "This one's already active. Nothing changed.",
  'at-cap': "Your account's set up, but you're at your check-in limit. Manage your practice to make room for this one.",
  started: 'Your practice is set up. Check in once a day. It takes about a minute.',
}

// Prefix for the per-activation, per-browser-session dismissal flag — not
// database state (no new table for this), just enough to stop the SAME
// nudge reappearing on every load within one sitting. It still resurfaces
// on a fresh visit if the facet is still disengaged, which is the point:
// this is a lazy, on-open check (handover §2.3), not a one-time dismissal.
const NUDGE_DISMISSED_KEY_PREFIX = 'known_nudge_dismissed_'

interface NudgeTarget {
  activationId: string
  facetId: string
}

export default function PracticeHomePage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const [data, setData] = useState<PracticeData | null>(null)
  const [checkedInToday, setCheckedInToday] = useState<Set<string>>(new Set())
  const [directionalBandCopy, setDirectionalBandCopy] = useState<Map<string, string>>(new Map())
  const [weeklyInsights, setWeeklyInsights] = useState<Map<string, WeeklyInsightResult>>(new Map())
  const [stages, setStages] = useState<Map<string, StageResult>>(new Map())
  const [weekCheckInDates, setWeekCheckInDates] = useState<string[]>([])
  const [seenReviews, setSeenReviews] = useState<Set<string>>(new Set())
  useEffect(() => { setSeenReviews(readSeenReviews()) }, [])
  const [notice, setNotice] = useState<string | null>(null)
  const [activatingFacet, setActivatingFacet] = useState<string | null>(null)
  const [candidateMessage, setCandidateMessage] = useState<string | null>(null)
  // Purpose line (rework Part 1) — shown once, right after a "+" activation
  // succeeds, naming which facet it's for. Client-side state only, not
  // persisted: gone on the next reload, same "said once, not nagged" rule
  // the rest of this page's copy already follows.
  const [justActivatedFacet, setJustActivatedFacet] = useState<string | null>(null)
  const [nudgeTarget, setNudgeTarget] = useState<NudgeTarget | null>(null)
  const [reportTraits, setReportTraits] = useState<ReturnType<typeof readReportTraits>>({ words: new Map(), strength: new Map(), directions: new Map(), quotes: new Map() })
  const [showAllCandidates, setShowAllCandidates] = useState(false)
  useEffect(() => { setReportTraits(readReportTraits()) }, [])
  // Been here before (this browser): the home greets instead of explaining.
  const [seenBefore, setSeenBefore] = useState(false)
  const seenChecked = useRef(false)
  useEffect(() => {
    if (seenChecked.current) return
    seenChecked.current = true
    try {
      if (localStorage.getItem(PRACTICE_SEEN_KEY)) setSeenBefore(true)
      else localStorage.setItem(PRACTICE_SEEN_KEY, new Date().toISOString())
    } catch {}
  }, [])

  async function checkForNudge(supabase: ReturnType<typeof createClient>, practiceData: PracticeData) {
    const active = activeActivations(practiceData)
    for (const a of active) {
      if (sessionStorage.getItem(NUDGE_DISMISSED_KEY_PREFIX + a.id)) continue
      const openPeriod = a.facet_activation_periods.find((p) => p.ended_at === null)
      if (!openPeriod) continue

      const { data: checkIns } = await supabase.from('check_ins').select('check_in_date, response_option').eq('facet_activation_id', a.id)
      if (isLowEngagement(checkIns ?? [], openPeriod.started_at)) {
        setNudgeTarget({ activationId: a.id, facetId: a.facet_id })
        return
      }
    }
    setNudgeTarget(null)
  }

  // Returns whether the refresh actually succeeded — callers that reload
  // after a mutation (activating a candidate) need to know, since a mutation
  // can succeed in the database while this refetch fails on a transient
  // network error. Silently leaving the old `data` in place in that case
  // would show a stale card with no indication the click actually worked —
  // surfacing it explicitly beats a UI that quietly lies about its own state.
  async function load(supabase: ReturnType<typeof createClient>, uid: string): Promise<boolean> {
    try {
      const practiceData = await fetchPracticeData(supabase, uid)
      setData(practiceData)
      const todayIds = await fetchTodayCheckedInActivationIds(supabase, uid)
      setCheckedInToday(todayIds)
      const directionalFacetIds = activeActivations(practiceData).filter((a) => a.directional).map((a) => a.facet_id)
      setDirectionalBandCopy(await fetchDirectionalBandCopy(supabase, uid, directionalFacetIds))
      setWeeklyInsights(await fetchWeeklyInsights(supabase, uid, practiceData.activations))
      setStages(await fetchStages(supabase, uid, practiceData.activations))
      if (PRACTICE_DAILY) {
        // Check-in days since last Monday across every trait: last week decides
        // whether there is a weekly review, this week is the one running.
        const { data: week } = await supabase.from('check_ins').select('check_in_date').eq('user_id', uid).gte('check_in_date', weekKey(subWeeks(startOfISOWeek(new Date()), 1)))
        setWeekCheckInDates(((week ?? []) as { check_in_date: string }[]).map((r) => r.check_in_date))
      }
      await checkForNudge(supabase, practiceData)
      setIsLoading(false)
      return true
    } catch (err) {
      console.error('[PracticeHome] load error:', err)
      setIsLoading(false)
      return false
    }
  }

  useEffect(() => {
    const search = new URLSearchParams(window.location.search)
    const noticeKey = search.get('notice')
    if (noticeKey && NOTICE_COPY[noticeKey]) setNotice(NOTICE_COPY[noticeKey])

    const supabase = createClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) {
        router.push('/')
        return
      }
      setUserId(user.id)
      load(supabase, user.id)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router])

  async function handleActivateCandidate(facetId: string) {
    if (!userId) return
    setActivatingFacet(facetId)
    setCandidateMessage(null)

    const supabase = createClient()
    const result = await activateFacet(supabase, userId, facetId, 'base_assessment')

    if (result.ok) {
      const refreshed = await load(supabase, userId)
      if (!refreshed) setCandidateMessage('Added, but the page could not refresh. Reload to see it.')
      else setJustActivatedFacet(facetId)
    } else if (result.reason === 'cap') {
      setCandidateMessage("You're at your check-in limit. Manage your practice to swap one out first.")
    } else {
      console.error('[PracticeHome] activate error:', result.message)
      setCandidateMessage('Something went wrong. Try again in a moment.')
    }
    setActivatingFacet(null)
  }

  function handleKeepNudgedFacetActive() {
    if (nudgeTarget) sessionStorage.setItem(NUDGE_DISMISSED_KEY_PREFIX + nudgeTarget.activationId, '1')
    setNudgeTarget(null)
  }

  if (isLoading || !data) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <p className="font-sans text-meta text-muted">Loading your practice…</p>
      </div>
    )
  }

  if (nudgeTarget) {
    // Nudge.dc.html — event-triggered (no check-ins in
    // LOW_ENGAGEMENT_NUDGE_THRESHOLD_DAYS), computed lazily right here on
    // load, never pushed. Non-gamified copy: no streak language, no guilt.
    return (
      <div className="min-h-screen bg-cream flex flex-col justify-center px-7" style={{ gap: 20 }}>
        <p className="font-sans text-meta text-muted">
          A quick check
        </p>
        <p className="font-display font-normal text-display-3 text-charcoal">
          {practiceName(nudgeTarget.facetId, reportTraits.words)} hasn&apos;t been landing lately.
        </p>
        <p className="font-sans text-body text-charcoal-soft">
          No pressure either way. We&apos;re just checking if this is still the right one to keep active.
        </p>
        <div className="flex flex-col" style={{ gap: 10, paddingTop: 8 }}>
          <button
            onClick={handleKeepNudgedFacetActive}
            className="font-sans font-medium text-ui"
            style={{ display: 'block', textAlign: 'center', padding: 14, borderRadius: 10, background: '#262420', color: '#F7F4ED' }}
          >
            Keep it active
          </button>
          <Link
            href="/practice/manage"
            className="font-sans font-medium text-ui text-charcoal-soft"
            style={{ display: 'block', textAlign: 'center', padding: 14, borderRadius: 10, border: '1px solid #DAD3C3' }}
          >
            Swap it for something else
          </Link>
        </div>
      </div>
    )
  }

  const active = activeActivations(data)
  // Returning: seen in this browser before, or following a trait since before today.
  const returning = seenBefore || active.some((a) => {
    const open = a.facet_activation_periods.find((p) => p.ended_at === null)
    return !!open && new Date(open.started_at) < startOfDay(new Date())
  })
  const reviews = reviewStatuses(
    active.map((a) => a.facet_activation_periods.find((p) => p.ended_at === null)?.started_at).filter((s): s is string => !!s),
    weekCheckInDates,
  )
  const candidates =orderByStrength(candidateFacetIds(data), (f) => reportTraits.strength.get(f) ?? 0)
    .map((i) => candidateFacetIds(data)[i])
  const shownCandidates = showAllCandidates ? candidates : candidates.slice(0, CANDIDATES_SHOWN)

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center px-6 py-12">
      <div className="w-full max-w-md">
        {PRACTICE_DAILY && returning ? (
          // Back again: a greeting instead of the explainer (NEXT_PUBLIC_PRACTICE_DAILY).
          <div style={{ marginBottom: 20 }}>
            <p className="font-sans text-meta text-muted" style={{ marginBottom: 4 }}>
              Your practice · {format(new Date(), 'EEEE d MMMM')}
            </p>
            <h1 className="font-display font-normal text-display-2 text-charcoal">Welcome back</h1>
          </div>
        ) : (
        <div className="flex items-start justify-between gap-3" style={{ marginBottom: 24 }}>
          <div>
            <p className="font-sans text-meta text-muted" style={{ marginBottom: 4 }}>
              Your practice
            </p>
            <h1 className="font-display font-normal text-display-2 text-charcoal">
              What you&apos;re noticing
            </h1>
            <p className="font-sans text-body text-charcoal-soft" style={{ marginTop: 10 }}>
              Your practice is where you work with what your report found. Pick up to four traits, check in on
              them for a moment each day, and see how they move over the weeks.
            </p>
            <p className="font-sans text-meta text-muted" style={{ marginTop: 8 }}>
              Pick a trait · Check in daily · Weekly read, 4-week report, quarterly review
            </p>
          </div>
        </div>
        )}

        {PRACTICE_DAILY && active.length > 0 && (() => {
          // One trait a day, in turn, with its line in the report's direction.
          const ordered = [...active].sort((x, y) => x.created_at.localeCompare(y.created_at))
          const today = ordered[affirmationIndex(ordered.length)]
          return <AffirmationCard facet={today.facet_id} word={practiceName(today.facet_id, reportTraits.words)} direction={reportTraits.directions.get(today.facet_id) ?? null} />
        })()}

        {notice && (
          <p
            className="font-sans text-body text-charcoal-soft"
            style={{ marginBottom: 20, padding: '12px 16px', borderRadius: 10, background: '#EFEBDF' }}
          >
            {notice}
          </p>
        )}

        {justActivatedFacet && (
          <p
            className="font-sans text-body text-charcoal-soft"
            style={{ marginBottom: 20, padding: '12px 16px', borderRadius: 10, background: '#EFEBDF' }}
          >
            {practiceName(justActivatedFacet, reportTraits.words)} added. {practicePurposeCopy(false)}
          </p>
        )}

        {PRACTICE_DAILY && active.length > 0 && (() => {
          // One check-in for the day across every active trait
          // (NEXT_PUBLIC_PRACTICE_DAILY) instead of a button on each card.
          const done = active.filter((a) => checkedInToday.has(a.id)).length
          const all = done === active.length
          return (
            <div style={{ marginBottom: 28, padding: 18, borderRadius: 14, background: '#FFFFFF', border: '1px solid #E5E1D5' }}>
              <p className="font-display font-normal text-display-4 text-charcoal" style={{ margin: 0 }}>
                {all ? 'Checked in today' : "Today's check-in"}
              </p>
              <p className="font-sans text-body text-charcoal-soft" style={{ margin: '6px 0 14px' }}>
                {all
                  ? 'Nothing more to do today. See you tomorrow.'
                  : done > 0
                  ? `${done} of ${active.length} answered so far. The rest take a moment.`
                  : `One question for each of your ${active.length} traits. About a minute.`}
              </p>
              {all ? (
                <Link href="/practice/checkin" className="font-sans text-ui text-muted" style={{ textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>
                  Change today&apos;s answers
                </Link>
              ) : (
                <Link href="/practice/checkin" className="font-sans font-medium text-ui" style={{ display: 'block', textAlign: 'center', padding: 13, minHeight: 44, boxSizing: 'border-box', borderRadius: 8, background: '#262420', color: '#F7F4ED' }}>
                  {done > 0 ? "Finish today's check-in" : 'Check in for today'}
                </Link>
              )}
            </div>
          )
        })()}

        {active.length > 0 && <div style={{ marginBottom: 28 }}>
          {/* Choosing which traits are active is editing this list, so the
              action sits on the list's own heading. */}
          <div className="flex items-baseline justify-between" style={{ marginBottom: 10 }}>
            <p className="font-sans text-meta text-muted">
              Active
            </p>
            <Link href="/practice/manage" className="font-sans text-ui text-muted" style={{ textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>
              Edit
            </Link>
          </div>

          {(
            <div className="flex flex-col gap-3">
              {active.map((a) => {
                const showBadge = showsDirectionalBadge(a, data.revealedFacetIds)
                const weekly = weeklyInsights.get(a.id)
                const weeklyProgress = weekly ? formatWeeklyProgress(weekly) : null
                const weeklyQualifies = weekly?.summary.qualifies ?? false
                const stage = stages.get(a.id)
                const stageLine = stage ? formatStageCompact(stage) : null
                return (
                  <PracticeHomeCard
                    key={a.id}
                    facetId={a.facet_id}
                    label={practiceName(a.facet_id, reportTraits.words)}
                    showBadge={showBadge}
                    bodyCopy={directionalBandCopy.get(a.facet_id)
                      ?? (PRACTICE_DAILY ? reportTraits.quotes.get(a.facet_id) ?? traitEndsLine(a.facet_id) : undefined)
                      ?? FACET_DESCRIPTIONS[a.facet_id] ?? ''}
                    extra={PRACTICE_DAILY ? <TraitLibraryLink facet={a.facet_id} newTab={false} /> : undefined}
                    stageLine={PRACTICE_DAILY ? null : stageLine}
                    icon={PRACTICE_DAILY ? <SmallBlob facet={a.facet_id} size={34} /> : undefined}
                    checkedInToday={checkedInToday.has(a.id)}
                    // The week's progress lives in "Your reviews" with the daily check-in.
                    weeklyQualifies={PRACTICE_DAILY ? false : weeklyQualifies}
                    weeklyProgress={PRACTICE_DAILY ? null : weeklyProgress}
                    hrefs={{ detail: `/practice/${a.id}`, checkin: `/practice/${a.id}/checkin`, report: `/practice/${a.id}/report` }}
                    hideCheckIn={PRACTICE_DAILY}
                  />
                )
              })}
            </div>
          )}
        </div>}

        {PRACTICE_DAILY && active.length > 0 && (
          // One review per timing across every trait, each saying how far off
          // it is (lib/known/practiceReviews.ts).
          <div style={{ marginBottom: 28 }}>
            <p className="font-sans text-meta text-muted" style={{ marginBottom: 10 }}>Your reviews</p>
            {PRACTICE_INSIGHT && <ReadyCard fresh={reviews.map((r) => r.latest).filter((l): l is FinishedReview => !!l && !seenReviews.has(l.key))} />}
            <div className="flex flex-col gap-2">
              {reviews.map((r) => {
                // A finished review not opened yet goes straight to it; otherwise the status.
                // With the insight reviews on, new ones sit in the card above instead.
                const fresh = !PRACTICE_INSIGHT && r.latest && !seenReviews.has(r.latest.key) ? r.latest : null
                return (
                  <Link
                    key={r.timing}
                    href={fresh ? fresh.href : `/practice/review/${r.timing}`}
                    style={{ padding: '14px 16px', borderRadius: 12, border: `1px solid ${fresh ? '#262420' : '#DAD3C3'}`, background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="font-sans font-medium text-ui text-charcoal" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {fresh && <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#D85A30' }} />}
                        {r.title}
                      </div>
                      <div className={`font-sans text-meta ${fresh ? 'font-medium text-charcoal' : 'text-muted'}`} style={{ marginTop: 2 }}>
                        {fresh ? `Ready: ${fresh.label}` : r.line}
                      </div>
                      {!fresh && (
                        <div style={{ marginTop: 10 }}>
                          {r.timing === 'week'
                            ? <WeekDays checkInDates={weekCheckInDates.filter((d) => d >= weekKey(r.current.start))} size={18} />
                            : <TimeTrack start={r.current.start} end={r.nextOn} />}
                        </div>
                      )}
                    </div>
                    <span aria-hidden="true" className="font-sans text-muted" style={{ fontSize: 16, flexShrink: 0 }}>→</span>
                  </Link>
                )
              })}
            </div>
          </div>
        )}

        {!PRACTICE_DAILY && data.activations.length > 0 && (
          <div style={{ marginBottom: 28 }}>
            <p className="font-sans text-meta text-muted" style={{ marginBottom: 10 }}>
              Your reviews
            </p>
            <div className="flex flex-col gap-2">
              {active.map((a) => {
                const ready = weeklyInsights.get(a.id)?.summary.qualifies ?? false
                return (
                  <Link
                    key={a.id}
                    href={`/practice/${a.id}/report`}
                    style={{
                      padding: '14px 16px', borderRadius: 12, border: '1px solid #DAD3C3', background: '#FFFFFF',
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
                    }}
                  >
                    <div>
                      <div className="font-sans font-medium text-ui text-charcoal">
                        {practiceName(a.facet_id, reportTraits.words)}
                      </div>
                      <div className={`font-sans text-meta ${ready ? 'font-medium text-charcoal' : 'text-muted'}`} style={{ marginTop: 2 }}>
                        {ready ? 'Your weekly read is ready' : 'Weekly read and 4-week report'}
                      </div>
                    </div>
                    <span aria-hidden="true" className="font-sans text-muted" style={{ fontSize: 16, flexShrink: 0 }}>→</span>
                  </Link>
                )
              })}
              <Link
                href="/practice/quarterly"
                style={{
                  padding: '14px 16px', borderRadius: 12, border: '1px solid #DAD3C3', background: '#FFFFFF',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
                }}
              >
                <div>
                  <div className="font-sans font-medium text-ui text-charcoal">
                    This quarter&apos;s review
                  </div>
                  <div className="font-sans text-meta text-muted" style={{ marginTop: 2 }}>
                    All your traits, over 90 days
                  </div>
                </div>
                <span aria-hidden="true" className="font-sans text-muted" style={{ fontSize: 16, flexShrink: 0 }}>→</span>
              </Link>
            </div>
          </div>
        )}

        {PRACTICE_DAILY && active.length > 0 ? (
          // What you follow, and that it can change: Manage holds the full list.
          <div style={{ padding: '16px 18px', borderRadius: 14, border: '1px solid #E5E1D5', background: '#FFFFFF' }}>
            <p className="font-sans text-meta text-muted" style={{ margin: '0 0 4px' }}>Your traits</p>
            <p className="font-sans text-body text-charcoal" style={{ margin: 0 }}>
              You&apos;re following {listWords(active.map((a) => practiceName(a.facet_id, reportTraits.words)))}.
              {active.length < ACTIVE_FACET_CAP ? ` You can follow up to ${ACTIVE_FACET_CAP}.` : ''} You can change this at any time.
            </p>
            <Link href="/practice/manage" className="font-sans font-medium text-ui text-charcoal" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, textDecoration: 'underline' }}>
              Change your traits
            </Link>
          </div>
        ) : (
        <div>
          <p className="font-sans text-meta text-muted" style={{ marginBottom: 10 }}>
            {active.length === 0 ? 'Pick a trait to start with' : 'Also noticed, not active yet'}
          </p>

          {candidateMessage && (
            <p className="font-sans text-meta" style={{ color: '#8a5a3d', marginBottom: 10 }}>
              {candidateMessage}
            </p>
          )}

          {candidates.length === 0 ? (
            <p className="font-sans text-body text-muted">
              Nothing else yet. As you reveal more patterns in your report, they&apos;ll show up here.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {shownCandidates.map((facetId) => (
                <div
                  key={facetId}
                  style={{
                    padding: '14px 16px', borderRadius: 12, border: '1px solid #DAD3C3', background: '#FFFFFF',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
                  }}
                >
                  <div>
                    <div
                      className={reportTraits.words.has(facetId) ? 'font-trait italic font-semibold text-display-4 text-charcoal' : 'font-sans font-medium text-ui text-charcoal'}
                    >
                      {practiceName(facetId, reportTraits.words)}
                    </div>
                    <div className="font-sans text-meta text-muted" style={{ marginTop: 2 }}>
                      {reportTraits.words.has(facetId) ? traitEndsLine(facetId) : 'From your report'}
                    </div>
                  </div>
                  <button
                    onClick={() => handleActivateCandidate(facetId)}
                    disabled={activatingFacet === facetId}
                    aria-label={`Activate ${practiceName(facetId, reportTraits.words)}`}
                    className="font-sans"
                    style={{ fontSize: 20, color: '#8C8A83', fontWeight: 300, flexShrink: 0, minWidth: 44, minHeight: 44, background: 'none', border: 'none', cursor: 'pointer' }}
                  >
                    +
                  </button>
                </div>
              ))}
              {candidates.length > CANDIDATES_SHOWN && (
                <button
                  onClick={() => setShowAllCandidates((v) => !v)}
                  className="font-sans text-ui text-muted"
                  style={{ alignSelf: 'center', marginTop: 6, minHeight: 44, textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer' }}
                >
                  {showAllCandidates ? 'Show fewer' : `Show all ${candidates.length}`}
                </button>
              )}
            </div>
          )}
        </div>
        )}

      </div>
    </div>
  )
}

// The lab design (report/lab/loop/insight): new reviews in one card above the
// status rows, each with its own button, the newest first in the list order.
const READY_NAME: Record<FinishedReview['timing'], { title: string; open: string }> = {
  week: { title: 'weekly', open: 'Open your week' },
  month: { title: '4-week', open: 'Open your 4 weeks' },
  quarter: { title: 'quarter', open: 'Open your quarter' },
}

function ReadyCard({ fresh }: { fresh: FinishedReview[] }) {
  if (!fresh.length) return null
  const names = fresh.map((f) => READY_NAME[f.timing].title)
  const title = fresh.length === 1
    ? `Your ${names[0]} review is ready`
    : `Your ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} reviews are ready`
  return (
    <section style={{ padding: '20px 18px 18px', borderRadius: 16, background: '#FFFFFF', border: '1.5px solid #262420', textAlign: 'center', marginBottom: 12 }}>
      <p style={{ ...type.ui, color: '#D85A30', margin: 0 }}>New</p>
      <p style={{ ...type.display3, color: '#262420', margin: '2px 0 0', textWrap: 'balance' } as CSSProperties}>{title}</p>
      <p style={{ ...type.body, color: '#56534D', margin: '8px auto 0', maxWidth: 360 }}>
        {fresh.length === 1 ? `${fresh[0].label}. ` : ''}See how the days went for each trait you follow, next to what your report found.
      </p>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 16 }}>
        {fresh.map((f, i) => (
          <Link key={f.key} href={f.href} style={{ ...type.ui, padding: '12px 20px', borderRadius: 9999, textDecoration: 'none', background: i === 0 ? '#262420' : 'transparent', color: i === 0 ? '#F7F4ED' : '#262420', border: i === 0 ? '1px solid #262420' : '1px solid #DAD3C3' }}>
            {READY_NAME[f.timing].open}
          </Link>
        ))}
      </div>
    </section>
  )
}
