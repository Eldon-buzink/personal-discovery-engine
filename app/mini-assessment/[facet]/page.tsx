'use client'

import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { useRouter, notFound } from 'next/navigation'
import QuestionCard from '@/components/known/QuestionCard'
import { type } from '@/lib/design/type'
import { createClient } from '@/lib/supabase/client'
import { fetchIsPaid } from '@/lib/known/paywall'
import {
  MINI_ASSESSMENT_SLUG_TO_FACET,
  MINI_ASSESSMENT_ITEMS,
  MINI_ASSESSMENT_DISPLAY_LABEL,
  type MiniAssessmentSlug,
} from '@/lib/known/miniAssessmentScoring'
import { preAnswerStorageKey } from '@/lib/known/miniAssessmentLanding'
import { submitMiniAssessment } from '@/app/actions/miniAssessment'

export default function MiniAssessmentQuizPage({ params }: { params: { facet: string } }) {
  const router = useRouter()
  const slug = params.facet as MiniAssessmentSlug
  const facet = MINI_ASSESSMENT_SLUG_TO_FACET[slug]

  const [started, setStarted] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [responses, setResponses] = useState<number[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [eligibilityChecked, setEligibilityChecked] = useState(false)

  // Handover §7.1 eligibility rule, confirmed in review: gate on is_paid —
  // mini-assessments are acquisition, not for existing paid users. This was
  // the quiz-ACCESS half of the "two-place enforcement" the doc calls for;
  // the other half (landing-page routing) belongs to the separate
  // 02-landing-page-handover.md build, not here. A logged-out or
  // logged-in-but-unpaid visitor is unaffected — this only redirects paid
  // users away.
  useEffect(() => {
    // Part C6: a tap on the landing page's first-statement preview may have
    // already answered question 1 — pick it up here, before anything
    // renders (eligibilityChecked still false), so there's no flash of
    // question 1 before jumping to question 2. One-shot: removed from
    // storage immediately so a later, unrelated visit to this same quiz
    // doesn't replay a stale answer.
    try {
      const key = preAnswerStorageKey(slug)
      const stored = sessionStorage.getItem(key)
      if (stored !== null) {
        sessionStorage.removeItem(key)
        const value = Number(stored)
        if (Number.isInteger(value) && value >= 1 && value <= 5) {
          setResponses([value])
          setCurrentIndex(1)
        }
      }
    } catch {
      // sessionStorage can throw (private mode, storage full) — fall back
      // to the normal empty-start state, same as if no pre-answer existed.
    }

    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (user) {
        const paid = await fetchIsPaid(user.id)
        if (paid) {
          router.push('/practice')
          return
        }
      }
      setEligibilityChecked(true)
    })
  }, [router, slug])

  if (!facet) notFound()
  if (!eligibilityChecked) return null

  const items = MINI_ASSESSMENT_ITEMS[facet]
  const displayLabel = MINI_ASSESSMENT_DISPLAY_LABEL[facet]

  async function handleNext(answer: string) {
    const value = Number(answer)
    const newResponses = [...responses, value]

    if (currentIndex + 1 < items.length) {
      setResponses(newResponses)
      setCurrentIndex((i) => i + 1)
      return
    }

    setIsSubmitting(true)

    // Saved and scored on the server (band computed there, row stamped with
    // this browser's signed anonymous id) — see app/actions/miniAssessment.ts.
    let data: { id: string; band: string }
    try {
      data = await submitMiniAssessment(slug, newResponses)
    } catch (err) {
      console.error('[MiniAssessmentQuiz] submit error:', err instanceof Error ? err.message : 'unknown error')
      setIsSubmitting(false)
      return
    }
    const band = data.band

    // Hand the raw per-item responses to the result page via sessionStorage,
    // keyed by the result row's own id — same browser, same tab lineage,
    // no RLS change needed to let the (possibly pre-signup) result page
    // read responses back out of the database. Purely an enhancement: the
    // result page falls back to band-only copy if this key is missing
    // (direct link, different browser, cleared storage).
    try {
      sessionStorage.setItem(`mini-assessment-responses-${data.id}`, JSON.stringify(newResponses))
    } catch {
      // sessionStorage can throw in rare cases (private mode, storage full)
      // — the result page's fallback handles a missing key either way.
    }

    router.push(`/mini-assessment/${slug}/result?id=${data.id}&band=${band}`)
  }

  if (!started) {
    return (
      <MiniOnboarding
        displayLabel={displayLabel}
        questionCount={items.length}
        onStart={() => setStarted(true)}
      />
    )
  }

  return (
    <>
      <div className="fixed top-6 left-1/2 -translate-x-1/2 z-10">
        <span className="font-sans text-meta text-muted">
          {displayLabel} quick check
        </span>
      </div>
      {isSubmitting ? (
        <FindingResultLoader />
      ) : (
        <QuestionCard
          key={currentIndex}
          questionNumber={currentIndex + 1}
          totalQuestions={items.length}
          question={items[currentIndex].text}
          format="dot-scale"
          onNext={handleNext}
          centered={false}
          scaleLabels={['Very Inaccurate', 'Very Accurate']}
        />
      )}
    </>
  )
}

// Short "before you begin" screen. Same layout and type as the full
// assessment's /onboarding (app/onboarding/OnboardingClient.tsx), scaled
// down for a 6-statement, 2-minute check: no list, one line of guidance.
function MiniOnboarding({
  displayLabel,
  questionCount,
  onStart,
}: {
  displayLabel: string
  questionCount: number
  onStart: () => void
}) {
  const [exiting, setExiting] = useState(false)

  function handleStart() {
    setExiting(true)
    setTimeout(onStart, 200)
  }

  const enter = (delayMs: number): CSSProperties => ({ animation: 'fadeIn var(--dur-enter) var(--ease) both', animationDelay: `${delayMs}ms` })

  return (
    <main
      style={{
        background: '#F7F4ED',
        minHeight: '100vh',
        padding: '64px 24px',
        transition: 'opacity var(--dur-ui) var(--ease), transform var(--dur-ui) var(--ease)',
        opacity: exiting ? 0 : 1,
        transform: exiting ? 'translateY(-12px)' : 'none',
      }}
    >
      <div style={{ maxWidth: 480, margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <span style={{ ...enter(0), fontFamily: 'var(--font-display)', fontSize: 15, color: '#8C8A83' }}>Bearing</span>
        <h1 style={{ ...type.display2, ...enter(100), color: '#262420', margin: '40px 0 14px', textWrap: 'balance' } as CSSProperties}>
          There&apos;s no wrong answer here.
        </h1>
        <p style={{ ...type.display4, ...enter(200), color: '#56534D', margin: '0 0 20px', maxWidth: 420 }}>
          A quick check on {displayLabel.toLowerCase()}: {questionCount} short statements.
        </p>
        <p style={{ ...type.body, ...enter(300), color: '#56534D', margin: '0 0 36px', maxWidth: 420 }}>
          Rate each one as it is for you right now. Go with your first instinct.
        </p>
        <div style={{ ...enter(400), width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            onClick={handleStart}
            style={{ ...type.ui, fontSize: 15, width: '100%', background: '#262420', color: '#F7F4ED', padding: '16px 24px', borderRadius: 9999, border: 'none', cursor: 'pointer' }}
          >
            Start
          </button>
          <p style={{ ...type.meta, margin: 0 }}>About 2 minutes</p>
        </div>
      </div>
    </main>
  )
}

function FindingResultLoader() {
  const [dots, setDots] = useState('.')

  useEffect(() => {
    const interval = setInterval(() => {
      setDots((d) => (d.length >= 3 ? '.' : d + '.'))
    }, 450)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center justify-center px-6">
      <p
        className="font-serif text-center"
        style={{ fontSize: 19, color: '#56534D', lineHeight: 1.55, marginBottom: 10 }}
      >
        Finding your result{dots}
      </p>
      <p className="font-sans text-center text-[13px]" style={{ color: '#8C8A83' }}>
        Just a moment.
      </p>
    </div>
  )
}
