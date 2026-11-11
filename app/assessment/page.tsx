'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { CSSProperties } from 'react'
import { useEffect, useLayoutEffect, useState } from 'react'
import AnimatedBlob from '@/components/known/AnimatedBlob'
import AuthModal from '@/components/known/AuthModal'
import { saveSignedInProgress } from '@/app/actions/anonymousSession'
import { answersToNextTrait } from '@/lib/known/savedProgress'
import { SAVED_PROGRESS_KEY, scheduleProgressAutosave } from '@/lib/known/progressAutosave'
import PaywallModal, { PAYWALL_ITEMS, PAYWALL_PRICE, PAYWALL_PRICE_NOTE, POST_AUTH_REOPEN_KEY } from '@/components/known/PaywallModal'
import PatternToast from '@/components/known/PatternToast'
import QuestionCard from '@/components/known/QuestionCard'
import { RING1_QUESTIONS, FACET_QUESTIONS, QUESTION_BY_ID } from '@/lib/known/ring1-questions'
import { computeFacetScore, getTraitWord } from '@/lib/known/scoring'
import { generateRing1Copy } from '@/app/actions/generatePatternCopy'
import { ring1ContentsAfter } from '@/lib/known/ring1Card'
import { facetAnswers } from '@/lib/known/ring1Evidence'
import { recordFacetReveals } from '@/app/actions/recordFacetReveals'
import { REVEAL_CAP, fetchIsPaid, isRevealCapped } from '@/lib/known/paywall'
import { createClient } from '@/lib/supabase/client'
import type { CompletedFacetRecord, PatternContent, PatternContentEntry } from '@/lib/known/types'

// ── Session types ─────────────────────────────────────────────────────────────

interface SessionResponse {
  questionId: number
  value: number
  answeredAt: string
}

interface PatternRecord {
  facet: string
  traitWord: string
  answeredAt: string
}

interface KnownSession {
  questionOrder: number[]
  responses: SessionResponse[]
  patternShown?: PatternRecord
  revealedFacets?: string[]
  patternContents?: PatternContentEntry[]
}

// ── Session helpers ───────────────────────────────────────────────────────────

const STORAGE_KEY = 'known_session'
const TOTAL = 120

function loadSession(): KnownSession {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { questionOrder: [], responses: [] }
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed) || typeof parsed !== 'object' || parsed === null) {
      return { questionOrder: [], responses: [] }
    }
    return {
      questionOrder: Array.isArray(parsed.questionOrder) ? parsed.questionOrder : [],
      responses: Array.isArray(parsed.responses) ? parsed.responses : [],
      patternShown: parsed.patternShown ?? undefined,
      revealedFacets: Array.isArray(parsed.revealedFacets) ? parsed.revealedFacets : undefined,
      patternContents: Array.isArray(parsed.patternContents)
        ? parsed.patternContents as PatternContentEntry[]
        : typeof parsed.patternContents === 'object' && parsed.patternContents !== null
          ? Object.entries(parsed.patternContents as Record<string, PatternContent>).map(([facet, content]) => ({
              facet,
              traitWord: parsed.patternShown?.facet === facet ? (parsed.patternShown as PatternRecord).traitWord : '',
              scoreDirection: 'mid' as const,
              content,
            }))
          : undefined,
    }
  } catch {
    return { questionOrder: [], responses: [] }
  }
}

function saveSession(session: KnownSession): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  // Saved progress (Finish later) follows along on the server.
  scheduleProgressAutosave()
}

function shuffle(ids: number[]): number[] {
  const a = [...ids]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function findFirstUnanswered(
  questionOrder: number[],
  answeredSet: Set<number>,
  fromIndex = 0
): number {
  for (let i = fromIndex; i < questionOrder.length; i++) {
    if (!answeredSet.has(questionOrder[i])) return i
  }
  return questionOrder.length
}

function scoreDirection(score: number): 'high' | 'mid' | 'low' {
  return score >= 3.5 ? 'high' : score >= 2.5 ? 'mid' : 'low'
}

// ── Sub-components ────────────────────────────────────────────────────────────

// The bar above the questions: back on the left, progress in the middle (the
// most prominent thing here), "Finish later" on the right, quieter. Before
// the first trait, progress counts down to it (worked out from the actual
// reveal rule, lib/known/savedProgress.ts); after that it shows the traits
// discovered so far and links to the report.
function TopBar({
  answeredCount, revealedCount, isPaid, toNextTrait, onBack, onFinishLater,
}: {
  answeredCount: number
  revealedCount: number
  isPaid: boolean
  toNextTrait: number | null
  onBack?: () => void
  onFinishLater: () => void
}) {
  const progress = (answeredCount / TOTAL) * 100
  const label = revealedCount > 0
    ? isPaid ? `${revealedCount} ${revealedCount === 1 ? 'trait' : 'traits'} discovered` : `${revealedCount} of ${REVEAL_CAP} traits discovered`
    : toNextTrait !== null
      ? `${toNextTrait} ${toNextTrait === 1 ? 'answer' : 'answers'} to your first trait`
      : 'Your first trait is next'
  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-14 bg-cream border-b border-line grid items-center px-3 sm:px-6" style={{ gridTemplateColumns: '1fr auto 1fr' }}>
      <div>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Previous question"
            className="font-sans text-ui text-charcoal-soft hover:text-charcoal inline-flex items-center gap-1.5"
            style={{ minHeight: 44, minWidth: 44, padding: '0 8px', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            <span aria-hidden="true">←</span>
            <span className="hidden sm:inline">Back</span>
          </button>
        )}
      </div>
      <div className="flex flex-col items-center gap-1.5" aria-live="polite">
        {revealedCount > 0 ? (
          <Link href="/report" className="font-sans font-medium text-ui text-charcoal" style={{ textDecoration: 'none' }}>
            {label} <span aria-hidden="true">→</span>
          </Link>
        ) : (
          <span className="font-sans font-medium text-ui text-charcoal">{label}</span>
        )}
        <div className="w-[140px] h-[3px] rounded-full bg-line overflow-hidden" aria-hidden="true">
          <div className="h-full rounded-full bg-charcoal transition-all duration-500" style={{ width: `${progress}%` }} />
        </div>
      </div>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onFinishLater}
          className="font-sans text-meta text-muted hover:text-charcoal"
          style={{ minHeight: 44, padding: '0 8px', background: 'none', border: 'none', cursor: 'pointer' }}
        >
          Finish later
        </button>
      </div>
    </header>
  )
}

function TagPill({ label }: { label: string }) {
  return (
    <span
      className="font-sans text-[11px] text-charcoal-soft"
      style={{
        border: '1px solid #C5C1B8',
        borderRadius: 20,
        padding: '4px 12px',
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </span>
  )
}

function FindingPatternLoader() {
  const [dots, setDots] = useState('.')
  const [showSecondary, setShowSecondary] = useState(false)

  useEffect(() => {
    const dotInterval = setInterval(() => {
      setDots((d) => (d.length >= 3 ? '.' : d + '.'))
    }, 500)
    const secondaryTimer = setTimeout(() => setShowSecondary(true), 1500)
    return () => { clearInterval(dotInterval); clearTimeout(secondaryTimer) }
  }, [])

  return (
    <div style={{ textAlign: 'center', paddingTop: 32 }}>
      <p style={{
        fontFamily: 'var(--font-display)',
        fontSize: 18,
        color: '#56534D',
        margin: '0 0 14px',
        lineHeight: 1.55,
      }}>
        Finding your pattern{dots}
      </p>
      <p style={{
        fontFamily: 'var(--font-body)',
        fontSize: 13,
        color: '#8C8A83',
        margin: 0,
        lineHeight: 1.6,
        opacity: showSecondary ? 1 : 0,
        transition: 'opacity 0.6s ease',
      }}>
        This is written specifically for your answers, not a template.
      </p>
    </div>
  )
}

function PatternDetectedScreen({
  record,
  isFirst,
  onKeepGoing,
  onReport,
}: {
  record: CompletedFacetRecord
  isFirst: boolean
  /** Shown in the top bar; kept for callers. */
  revealedCount?: number
  onKeepGoing: () => void
  onReport: () => void
}) {
  const f = (delay: number, duration = 0.6): CSSProperties => ({
    animation: `fadeIn ${duration}s ease both`,
    animationDelay: `${delay}ms`,
  })

  const { traitWord, answeredCount, content, copyFailed } = record
  // A failed card must never block the assessment: the buttons show as
  // soon as the copy is in OR has failed.
  const isLoading = content === null && !copyFailed

  return (
    <div className="min-h-[90vh] bg-cream flex flex-col items-center justify-center px-6 py-12">
      <div className="flex flex-col items-center w-full max-w-[380px]">

        {/* One meta line. The count of traits found is already in the top bar. */}
        <p className="font-sans text-[13px] text-muted" style={{ ...f(0), marginBottom: 24 }}>
          {isFirst ? 'Your first pattern' : 'Another pattern'} · {answeredCount} answers
        </p>

        {/* Blob — fixed 280px container prevents layout shift */}
        <div style={{ height: 280, overflow: 'visible', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div
            style={{
              position: 'relative',
              width: 220,
              height: 220,
              overflow: 'visible',
              transformOrigin: 'center center',
              animation: 'blobReveal 1.1s cubic-bezier(0.22,1,0.36,1) both',
              animationDelay: '400ms',
            }}
          >
            <AnimatedBlob
              seed={`ring1-pattern-${traitWord.toLowerCase()}`}
              hueOffset={record.hueOffset}
              word={traitWord}
              size={220}
            />
            <div
              style={{
                position: 'absolute',
                inset: 6,
                borderRadius: '50%',
                border: '1px solid hsl(8, 50%, 65%)',
                pointerEvents: 'none',
                animation: 'pulseRing 2.4s ease-out both',
                animationDelay: '1200ms',
              }}
            />
          </div>
        </div>

        {/* Loading vs loaded content — min-height reserves space so blob doesn't jump */}
        {/* Space is held only while the card is being written; once it's in, the buttons follow the text. */}
        <div style={{ width: '100%', minHeight: isLoading ? 420 : undefined }}>
          {isLoading ? (
            <FindingPatternLoader />
          ) : content === null ? (
            <p className="font-sans text-[14px] leading-[1.6] text-muted text-center mt-8" style={f(0)}>
              We couldn&apos;t write this one just now. Your result is saved and we&apos;ll try again on your report.
            </p>
          ) : (
            <>
              {/* Quote */}
              <p
                className="font-serif text-[18px] leading-[1.55] text-charcoal-soft text-center mt-8"
                style={f(0)}
              >
                {content!.trait_quote}
              </p>

              {/* Body — where it shows up, what it gives, what it costs. Older
                  cached content predates `body`; its where_it_shows_up stands
                  in. Go deeper / Worth trying are no longer shown for Ring 1. */}
              {(content!.body ?? content!.where_it_shows_up) && (
                <p
                  className="font-sans text-[14.5px] leading-[1.65] text-charcoal-soft text-center mt-4"
                  style={f(150)}
                >
                  {content!.body ?? content!.where_it_shows_up}
                </p>
              )}

              {/* Tags */}
              <div
                className="flex flex-wrap justify-center gap-2 mt-5"
                style={{ ...f(300), marginBottom: 4 }}
              >
                {content!.tags.map((tag) => (
                  <TagPill key={tag} label={tag} />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Action buttons — shown once content is ready */}
        {!isLoading && (
          <div className="flex flex-col gap-3 w-full mt-6" style={f(1900)}>
            <button
              onClick={onKeepGoing}
              className="w-full rounded-[10px] py-4 px-5 flex flex-col text-left"
              style={{ background: '#262420' }}
            >
              <span className="font-sans text-[15px] font-medium text-cream">
                Keep going
              </span>
              <span className="font-sans text-[12px] mt-1" style={{ color: 'rgba(247,244,237,0.6)' }}>
                A few more questions sharpen what else is there
              </span>
            </button>

            <button
              onClick={onReport}
              className="w-full rounded-[10px] py-4 px-5 flex flex-col text-left border border-line"
              style={{ background: '#ffffff' }}
            >
              <span className="font-sans text-[15px] font-medium text-charcoal">
                See what we found
              </span>
              <span className="font-sans text-[12px] text-muted mt-1">
                Go to your report now. You can always come back.
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function PatternOverlay({
  record,
  revealedCount,
  onClose,
  onReport,
}: {
  record: CompletedFacetRecord
  revealedCount: number
  onClose: () => void
  onReport: () => void
}) {
  return (
    <div
      className="fixed inset-0 bg-cream overflow-y-auto"
      style={{ zIndex: 4500 }}
    >
      <button
        onClick={onClose}
        className="fixed top-4 left-4 font-sans text-sm text-muted z-[4600]"
        style={{ background: 'none', border: 'none', cursor: 'pointer' }}
      >
        ← Back
      </button>
      <div className="pt-10">
        <PatternDetectedScreen
          record={record}
          isFirst={false}
          revealedCount={revealedCount}
          onKeepGoing={onClose}
          onReport={onReport}
        />
      </div>
    </div>
  )
}

function LockScreen({
  revealedCount,
  onUnlock,
  onViewReport,
}: {
  revealedCount: number
  onUnlock: () => void
  onViewReport: () => void
}) {
  const f = (delay: number, duration = 0.6): CSSProperties => ({
    animation: `fadeIn ${duration}s ease both`,
    animationDelay: `${delay}ms`,
  })

  return (
    <div className="min-h-[90vh] bg-cream flex flex-col items-center justify-center px-6 py-12">
      <div className="flex flex-col items-center w-full max-w-[380px]">
        {/* What the full report adds and its price, the same as the paywall, so
            the button can go straight to paying. The trait count is in the top bar. */}
        <p
          className="font-serif text-charcoal text-center"
          style={{ ...f(0), fontSize: 24, lineHeight: 1.3, margin: '0 0 10px' }}
        >
          Your {revealedCount === REVEAL_CAP ? 'five' : revealedCount} free traits are in.
        </p>

        <p
          className="font-sans text-charcoal-soft text-center"
          style={{ ...f(150), fontSize: 15, lineHeight: 1.6, margin: '0 0 20px' }}
        >
          Your report is ready with these. The full picture adds:
        </p>

        <ul style={{ ...f(300), listStyle: 'none', margin: '0 0 22px', padding: 0, display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }}>
          {PAYWALL_ITEMS.map((item) => (
            <li key={item} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <span aria-hidden="true" style={{ flexShrink: 0, width: 6, height: 6, borderRadius: '50%', background: '#8C8A83', marginTop: 9 }} />
              <span className="font-sans text-charcoal-soft" style={{ fontSize: 14, lineHeight: 1.55 }}>{item}</span>
            </li>
          ))}
        </ul>

        <div className="flex items-baseline justify-center gap-2" style={{ ...f(400), marginBottom: 22 }}>
          <span className="font-serif text-charcoal" style={{ fontSize: 30 }}>{PAYWALL_PRICE}</span>
          <span className="font-sans text-muted" style={{ fontSize: 13 }}>{PAYWALL_PRICE_NOTE}</span>
        </div>

        <div className="flex flex-col gap-3 w-full" style={f(450)}>
          <button
            onClick={onUnlock}
            className="w-full rounded-[10px] py-4 px-5 text-center"
            style={{ background: '#262420' }}
          >
            <span className="font-sans text-[15px] font-medium text-cream">Unlock the full picture</span>
          </button>

          <button
            onClick={onViewReport}
            className="w-full rounded-[10px] py-4 px-5 text-center border border-line"
            style={{ background: '#ffffff' }}
          >
            <span className="font-sans text-[15px] font-medium text-charcoal">View your report</span>
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function AssessmentPage() {
  const router = useRouter()

  const [questionOrder, setQuestionOrder] = useState<number[]>([])
  const [answeredMap, setAnsweredMap] = useState<Map<number, number>>(new Map())
  const [currentIndex, setCurrentIndex] = useState(0)

  // First-pattern full-screen reveal
  const [viewingPattern, setViewingPattern] = useState(false)
  // Dev shortcuts (bottom right): development builds only, and only with ?dev=1 in the URL,
  // so they stay out of the way when reviewing the design locally.
  const [showDevTools, setShowDevTools] = useState(false)
  useEffect(() => {
    if (process.env.NODE_ENV === 'development' && new URLSearchParams(window.location.search).get('dev') === '1') setShowDevTools(true)
  }, [])

  // All completed facets (first + subsequent), in reveal order
  const [completedFacets, setCompletedFacets] = useState<CompletedFacetRecord[]>([])

  // Toast queue for subsequent patterns
  const [activeToast, setActiveToast] = useState<CompletedFacetRecord | null>(null)
  const [toastQueue, setToastQueue] = useState<CompletedFacetRecord[]>([])

  // Overlay when user taps "See it →" on a toast
  const [overlayFacet, setOverlayFacet] = useState<string | null>(null)

  const [modalOpen, setModalOpen] = useState(false) // AuthModal, save-progress
  const [modalLeaving, setModalLeaving] = useState(false) // opened by Finish later

  // Paywall — see lib/known/paywall.ts. isPaid is read from Supabase
  // (public.users, written only by the Stripe webhook); isAuthenticated is
  // checked for real via Supabase on mount and passed into PaywallModal,
  // which decides internally whether to show its login step or go straight
  // to payment.
  const [isPaid, setIsPaidState] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [paywallOpen, setPaywallOpen] = useState(false)
  const [paywallInitialView, setPaywallInitialView] = useState<'payment' | 'checkout' | 'pay'>('payment')
  // Set from ?session_id= when the page loads back from a Stripe redirect
  // (iDEAL/Bancontact bank auth) — see PaywallModal's resumeSessionId doc
  // comment. Checked in the same effect/tick as userId below, not a separate
  // mount effect, so PaywallModal never receives resumeSessionId ahead of
  // the userId it needs for its confirm/poll cycle.
  const [resumeSessionId, setResumeSessionId] = useState<string | null>(null)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsAuthenticated(!!session)
      const uid = session?.user.id ?? null
      setUserId(uid)
      fetchIsPaid(uid).then(setIsPaidState)

      // Just came back from PaywallModal's login-step magic link specifically
      // to pay — reopen straight into checkout instead of making them click
      // "Unlock" again from scratch.
      if (session && localStorage.getItem(POST_AUTH_REOPEN_KEY) === '1') {
        localStorage.removeItem(POST_AUTH_REOPEN_KEY)
        setPaywallInitialView('checkout')
        setPaywallOpen(true)
      }

      // Just came back from authenticating an iDEAL/Bancontact payment with
      // their bank. Cleaned from the URL immediately so a refresh doesn't
      // re-trigger it.
      const sessionId = new URLSearchParams(window.location.search).get('session_id')
      if (sessionId) {
        window.history.replaceState(null, '', window.location.pathname)
        setResumeSessionId(sessionId)
        setPaywallOpen(true)
      }
    })
  }, [])

  // ── Transition state ───────────────────────────────────────────────────────
  const [questionOpacity, setQuestionOpacity] = useState(1)
  const [creamOpacity, setCreamOpacity] = useState(0)
  const [creamDuration, setCreamDuration] = useState('0.35s')
  const [entryStyle, setEntryStyle] = useState<CSSProperties>({ opacity: 1 })

  useLayoutEffect(() => {
    if (sessionStorage.getItem('known_from') !== 'onboarding') return
    sessionStorage.removeItem('known_from')
    setEntryStyle({ opacity: 0, transform: 'translateY(20px)' })
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setEntryStyle({ opacity: 1, transform: 'translateY(0)', transition: 'opacity 0.45s ease, transform 0.45s ease' })
      })
    })
  }, [])

  // Dequeue next toast when active slot clears
  useEffect(() => {
    if (activeToast === null && toastQueue.length > 0) {
      const [next, ...rest] = toastQueue
      setActiveToast(next)
      setToastQueue(rest)
    }
  }, [activeToast, toastQueue])

  // Restore or initialise session
  useEffect(() => {
    const stored = loadSession()

    // If stored order isn't the full 120-item list the session is from a previous
    // version. Start completely fresh — preserving a stale patternShown would
    // permanently block pattern detection.
    let session: KnownSession
    if (stored.questionOrder.length === TOTAL) {
      session = stored
    } else {
      session = { questionOrder: shuffle(RING1_QUESTIONS.map((q) => q.id)), responses: [] }
      saveSession(session)
    }

    const map = new Map<number, number>()
    for (const r of session.responses) {
      map.set(r.questionId, r.value)
    }

    const answeredSet = new Set(map.keys())
    const firstUnanswered = findFirstUnanswered(session.questionOrder, answeredSet)

    setQuestionOrder(session.questionOrder)
    setAnsweredMap(map)
    setCurrentIndex(firstUnanswered)

    // Rebuild completedFacets from session. revealedFacets tracks all reveals;
    // fall back to patternShown for sessions saved before revealedFacets existed.
    let facetNames: string[] = session.revealedFacets ?? []
    if (facetNames.length === 0 && session.patternShown) {
      facetNames = [session.patternShown.facet]
    }

    if (facetNames.length > 0) {
      const restored: CompletedFacetRecord[] = facetNames.map((facet, idx) => {
        const score = computeFacetScore(facet, map) ?? 3.0
        const word = session.patternShown?.facet === facet
          ? session.patternShown.traitWord
          : getTraitWord(facet, score)
        const dir = scoreDirection(score)
        return { facet, traitWord: word, scoreDirection: dir, hueOffset: idx, answeredCount: map.size, content: null }
      })
      setCompletedFacets(restored)
    }
  }, [])

  // ── Pattern trigger helper ─────────────────────────────────────────────────

  function triggerReveal(
    facet: string,
    traitWord: string,
    dir: 'high' | 'mid' | 'low',
    answeredCount: number,
    session: KnownSession,
    newRevealedFacets: string[]
  ) {
    const hueOffset = newRevealedFacets.length - 1
    const record: CompletedFacetRecord = {
      facet, traitWord, scoreDirection: dir, hueOffset, answeredCount, content: null,
    }

    const isFirst = !session.patternShown

    setCompletedFacets((prev) => {
      if (prev.some((r) => r.facet === facet)) return prev
      return [...prev, record]
    })

    // Fire-and-forget — only covers the case where an account already
    // exists at reveal time (a paid user continuing past the free cap, or a
    // returning signed-in user). The far more common case — reveals that
    // happen before signup — gets backfilled in bulk from
    // revealedFacets once the anonymous session is claimed; see
    // app/auth/claim/page.tsx.
    if (userId) {
      recordFacetReveals([facet]).catch((err) =>
        console.error('[triggerReveal] recordFacetReveals error:', err)
      )
    }

    // Free tier caps at REVEAL_CAP traits, enforced here (before generation),
    // not just at render — a paid user has no cap. Reads the isPaid state
    // captured when triggerReveal was defined this render, which is fine —
    // it can only go stale mid-render if payment completes in the same tick
    // a reveal fires, which doesn't happen (checkout is a modal, separate flow).
    const withinCap = isPaid || newRevealedFacets.length <= REVEAL_CAP
    const reachesCap = !isPaid && newRevealedFacets.length === REVEAL_CAP

    if (isFirst) {
      const patternRecord: PatternRecord = { facet, traitWord, answeredAt: new Date().toISOString() }
      saveSession({ ...session, patternShown: patternRecord, revealedFacets: newRevealedFacets })

      // Transition 2: question fades → cream beat → blob emerges
      setQuestionOpacity(0)
      setTimeout(() => { setCreamDuration('0.35s'); setCreamOpacity(1) }, 500)
      setTimeout(() => { setViewingPattern(true); setQuestionOpacity(1) }, 900)
      setTimeout(() => { setCreamDuration('0.6s'); setCreamOpacity(0) }, 1700)
    } else {
      saveSession({ ...session, revealedFacets: newRevealedFacets })
      // The cap-reaching reveal skips the toast — the lock screen takes over
      // immediately instead (derived from completedFacets.length at render time).
      if (!reachesCap) {
        setToastQueue((prev) => [...prev, record])
      }
    }

    if (!withinCap) return // past the free cap — no Haiku call, no stored content

    // Use cached content if already generated; otherwise call API
    const cachedContent = loadSession().patternContents?.find((e) => e.facet === facet)?.content ?? null
    if (cachedContent) {
      setCompletedFacets((prev) => prev.map((r) => (r.facet === facet ? { ...r, content: cachedContent } : r)))
      setActiveToast((cur) => (cur?.facet === facet ? { ...cur, content: cachedContent } : cur))
      setToastQueue((q) => q.map((r) => (r.facet === facet ? { ...r, content: cachedContent } : r)))
    } else {
      const assessmentId = localStorage.getItem('known_pending_session_id')
      // On failure nothing is saved: the record shows a neutral line and its
      // content stays null in the session, so the report generates it later.
      const markFailed = () => {
        setCompletedFacets((prev) => prev.map((r) => (r.facet === facet ? { ...r, copyFailed: true } : r)))
        setActiveToast((cur) => (cur?.facet === facet ? { ...cur, copyFailed: true } : cur))
        setToastQueue((q) => q.map((r) => (r.facet === facet ? { ...r, copyFailed: true } : r)))
      }
      const answers = facetAnswers(facet, new Map(session.responses.map((r) => [r.questionId, r.value])))
      generateRing1Copy(facet, traitWord, dir, assessmentId, answers)
        .then(({ content }) => {
          const s = loadSession()
          const patternContents = ring1ContentsAfter(s.patternContents ?? [], { facet, traitWord, scoreDirection: dir }, content)
          if (!content || !patternContents) return markFailed()
          setCompletedFacets((prev) => prev.map((r) => (r.facet === facet ? { ...r, content } : r)))
          setActiveToast((cur) => (cur?.facet === facet ? { ...cur, content } : cur))
          setToastQueue((q) => q.map((r) => (r.facet === facet ? { ...r, content } : r)))
          saveSession({ ...s, patternContents })
        })
        .catch(markFailed)
    }
  }

  // ── Handlers ───────────────────────────────────────────────────────────────

  function handleNext(value: string) {
    const numValue = parseInt(value, 10)
    const questionId = questionOrder[currentIndex]
    if (!questionId) return

    const session = loadSession()
    const responses = session.responses.filter((r) => r.questionId !== questionId)
    responses.push({ questionId, value: numValue, answeredAt: new Date().toISOString() })
    const updatedSession: KnownSession = { ...session, responses }
    saveSession(updatedSession)

    const newMap = new Map(answeredMap)
    newMap.set(questionId, numValue)
    setAnsweredMap(newMap)

    const item = QUESTION_BY_ID.get(questionId)
    if (process.env.NODE_ENV === 'development' && item) {
      const facetItems = FACET_QUESTIONS.get(item.facet) ?? []
      console.log(
        '[pattern check] qId:', questionId,
        '| facet:', item.facet,
        '| facet IDs:', facetItems.map((q) => q.id),
        '| answered:', facetItems.filter((q) => newMap.has(q.id)).map((q) => q.id),
      )
    }

    if (item) {
      const facetItems = FACET_QUESTIONS.get(item.facet) ?? []
      const allAnswered = facetItems.every((q) => newMap.has(q.id))
      const alreadyRevealed = (updatedSession.revealedFacets ?? []).includes(item.facet)

      if (allAnswered && !alreadyRevealed) {
        const score = computeFacetScore(item.facet, newMap)!
        const traitWord = getTraitWord(item.facet, score)
        const dir = scoreDirection(score)
        const newRevealedFacets = [...(updatedSession.revealedFacets ?? []), item.facet]
        triggerReveal(item.facet, traitWord, dir, newMap.size, updatedSession, newRevealedFacets)
      }
    }

    // After going back, step forward one question at a time through the
    // ones already answered (each shows its answer); otherwise on to the
    // next unanswered one, as before.
    const following = questionOrder[currentIndex + 1]
    const next = following !== undefined && newMap.has(following)
      ? currentIndex + 1
      : findFirstUnanswered(questionOrder, new Set(newMap.keys()), currentIndex + 1)
    setCurrentIndex(next)
  }

  // The nearest answered question before this one, or -1 at the start.
  function previousAnsweredIndex(): number {
    for (let i = Math.min(currentIndex, questionOrder.length) - 1; i >= 0; i--) {
      if (answeredMap.has(questionOrder[i])) return i
    }
    return -1
  }

  function handleBack() {
    const prev = previousAnsweredIndex()
    if (prev >= 0) setCurrentIndex(prev)
  }

  function handleKeepGoing() {
    setViewingPattern(false)
    // Early, skippable "save your progress" prompt — matches
    // reference/known-full-flow-transitions.html's patternContinue trigger.
    // Only worth showing if there's not already an account to save to.
    // AuthModal is scoped to exactly this one trigger now.
    if (!isAuthenticated) {
      setModalLeaving(false)
      setModalOpen(true)
    }
  }

  // "Finish later" in the top bar, at any point. Signed out: the save
  // prompt (email, then the link). Signed in: the progress already belongs
  // to the account, so it is saved there and the person goes back to the
  // start page, which says it's saved.
  async function handleFinishLater() {
    if (!isAuthenticated) {
      setModalLeaving(true)
      setModalOpen(true)
      return
    }
    let saved = false
    try {
      const result = await saveSignedInProgress(loadSession())
      if (result) {
        localStorage.setItem(SAVED_PROGRESS_KEY, result.id)
        saved = true
      }
    } catch (err) {
      console.error('[assessment] finish later save error:', err instanceof Error ? err.message : 'unknown error')
    }
    router.push(saved ? '/onboarding?saved=1' : '/onboarding')
  }

  function handleReport() {
    // Snap cream to full immediately — no animation gap during navigation
    setCreamDuration('0s')
    setCreamOpacity(1)
    requestAnimationFrame(() => {
      sessionStorage.setItem('known_from', 'pattern')
      router.push('/report')
    })
  }

  // Every post-cap unlock action opens the same PaywallModal — it decides
  // internally (from isAuthenticated) whether to show its login step first.
  function handleUnlockClick() {
    // The free-limit screen already shows what you get and the price, so go straight to paying.
    setPaywallInitialView('pay')
    setPaywallOpen(true)
  }

  // Dev shortcut: pre-fill C6 Cautiousness items to reliably produce "Deliberate"
  function handleDevSkip() {
    console.log('[handleDevSkip] called')
    const session = loadSession()
    console.log('[handleDevSkip] patternShown:', session.patternShown ?? 'none')

    // values chosen so avg after reverse-scoring = 3.0 → Mid → "Deliberate"
    // items 117,118,119 are + keyed | item 120 is - keyed: reverse(4) = 2
    const devAnswers: Array<[number, number]> = [
      [117, 3], [118, 4], [119, 3], [120, 4],
    ]

    // Build a clean session with no prior pattern state so we can re-trigger cleanly
    let responses = [...session.responses]
    const sessionBase: KnownSession = { questionOrder: session.questionOrder, responses }
    const newMap = new Map(answeredMap)
    for (const [qId, val] of devAnswers) {
      responses = responses.filter((r) => r.questionId !== qId)
      responses.push({ questionId: qId, value: val, answeredAt: new Date().toISOString() })
      newMap.set(qId, val)
    }

    const freshSession: KnownSession = { ...sessionBase, responses }
    const score = computeFacetScore('Cautiousness', newMap)!
    const traitWord = getTraitWord('Cautiousness', score)
    const dir = scoreDirection(score)

    setAnsweredMap(newMap)
    setCompletedFacets([])
    setViewingPattern(false)

    const newAnsweredSet = new Set(newMap.keys())
    setCurrentIndex(findFirstUnanswered(questionOrder, newAnsweredSet, 0))

    triggerReveal('Cautiousness', traitWord, dir, newMap.size, freshSession, ['Cautiousness'])
  }

  // Dev: add Self-Efficacy as a second pattern (additive — does not reset session)
  function handleDevPattern2() {
    const session = loadSession()
    const existingRevealed = session.revealedFacets ?? []
    if (existingRevealed.includes('Self-Efficacy')) return

    const devAnswers: Array<[number, number]> = [[5, 4], [35, 4], [65, 4], [95, 4]]
    let responses = [...session.responses]
    const newMap = new Map(answeredMap)
    for (const [qId, val] of devAnswers) {
      responses = responses.filter((r) => r.questionId !== qId)
      responses.push({ questionId: qId, value: val, answeredAt: new Date().toISOString() })
      newMap.set(qId, val)
    }

    const updatedSession: KnownSession = { ...session, responses }
    const score = computeFacetScore('Self-Efficacy', newMap)!
    const traitWord = getTraitWord('Self-Efficacy', score)
    const dir = scoreDirection(score)
    const newRevealedFacets = [...existingRevealed, 'Self-Efficacy']

    setAnsweredMap(newMap)
    setCurrentIndex(findFirstUnanswered(questionOrder, new Set(newMap.keys()), 0))
    triggerReveal('Self-Efficacy', traitWord, dir, newMap.size, updatedSession, newRevealedFacets)
  }

  // Dev: add Friendliness as a third pattern (additive — does not reset session)
  function handleDevPattern3() {
    const session = loadSession()
    const existingRevealed = session.revealedFacets ?? []
    if (existingRevealed.includes('Friendliness')) return

    const devAnswers: Array<[number, number]> = [[2, 4], [32, 4], [62, 4], [92, 4]]
    let responses = [...session.responses]
    const newMap = new Map(answeredMap)
    for (const [qId, val] of devAnswers) {
      responses = responses.filter((r) => r.questionId !== qId)
      responses.push({ questionId: qId, value: val, answeredAt: new Date().toISOString() })
      newMap.set(qId, val)
    }

    const updatedSession: KnownSession = { ...session, responses }
    const score = computeFacetScore('Friendliness', newMap)!
    const traitWord = getTraitWord('Friendliness', score)
    const dir = scoreDirection(score)
    const newRevealedFacets = [...existingRevealed, 'Friendliness']

    setAnsweredMap(newMap)
    setCurrentIndex(findFirstUnanswered(questionOrder, new Set(newMap.keys()), 0))
    triggerReveal('Friendliness', traitWord, dir, newMap.size, updatedSession, newRevealedFacets)
  }

  // Dev: reveal one named facet on top of whatever's already revealed, using
  // the actual FACET_QUESTIONS data instead of hardcoded IDs like Pattern2/3
  // (kept those two as-is; this is the generic version for facets 4 and 5).
  function handleDevRevealFacet(facet: string, highDirection: boolean) {
    const session = loadSession()
    const existingRevealed = session.revealedFacets ?? []
    if (existingRevealed.includes(facet)) return

    let responses = [...session.responses]
    const newMap = new Map(answeredMap)
    for (const q of FACET_QUESTIONS.get(facet) ?? []) {
      const val = highDirection ? (q.reverseScored ? 2 : 4) : (q.reverseScored ? 4 : 2)
      responses = responses.filter((r) => r.questionId !== q.id)
      responses.push({ questionId: q.id, value: val, answeredAt: new Date().toISOString() })
      newMap.set(q.id, val)
    }

    const updatedSession: KnownSession = { ...session, responses }
    const score = computeFacetScore(facet, newMap)!
    const traitWord = getTraitWord(facet, score)
    const dir = scoreDirection(score)
    const newRevealedFacets = [...existingRevealed, facet]

    setAnsweredMap(newMap)
    setCurrentIndex(findFirstUnanswered(questionOrder, new Set(newMap.keys()), 0))
    triggerReveal(facet, traitWord, dir, newMap.size, updatedSession, newRevealedFacets)
  }

  // Dev: add Anxiety as a 4th pattern (additive — does not reset session)
  function handleDevPattern4() {
    handleDevRevealFacet('Anxiety', false) // low Anxiety, same convention as handleDevFullSession
  }

  // Dev: add Intellect as a 5th pattern — this is the one that reaches REVEAL_CAP
  // and should trigger the lock screen instead of a toast.
  function handleDevPattern5() {
    handleDevRevealFacet('Intellect', true)
  }

  // Dev: inject all 120 answers and jump directly to /report (skips pattern screen)
  function handleDevFullSession() {
    const answers = new Map<number, number>()
    for (const q of RING1_QUESTIONS) answers.set(q.id, 3)

    const bumpHigh = (facet: string) => {
      for (const q of (FACET_QUESTIONS.get(facet) ?? []))
        answers.set(q.id, q.reverseScored ? 2 : 4)
    }
    const bumpLow = (facet: string) => {
      for (const q of (FACET_QUESTIONS.get(facet) ?? []))
        answers.set(q.id, q.reverseScored ? 4 : 2)
    }

    bumpHigh('Cautiousness')
    bumpHigh('Self-Efficacy')
    bumpHigh('Friendliness')
    bumpLow('Anxiety')
    bumpHigh('Intellect')

    const responses = Array.from(answers.entries()).map(([questionId, value]) => ({
      questionId, value, answeredAt: new Date().toISOString(),
    }))

    const existing = loadSession()
    saveSession({
      questionOrder: RING1_QUESTIONS.map(q => q.id),
      responses,
      revealedFacets: ['Cautiousness', 'Self-Efficacy', 'Friendliness'],
      patternContents: existing.patternContents,
    })

    router.push('/report')
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  const currentQuestionId = questionOrder[currentIndex]
  const currentQuestion = currentQuestionId ? QUESTION_BY_ID.get(currentQuestionId) : undefined
  const allDone = currentIndex >= TOTAL
  const firstPattern = completedFacets[0] ?? null
  const isLocked = isRevealCapped(completedFacets.length, isPaid)

  // Overlay record (live — updates when AI content arrives)
  const overlayRecord = overlayFacet
    ? completedFacets.find((r) => r.facet === overlayFacet) ?? null
    : null

  return (
    <>
      {/* Cream overlay for transition 2 (question → pattern) */}
      <div style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2000,
        background: '#F5F2EB',
        opacity: creamOpacity,
        pointerEvents: 'none',
        transition: `opacity ${creamDuration} ease`,
      }} />

      <TopBar
        answeredCount={answeredMap.size}
        revealedCount={completedFacets.length}
        isPaid={isPaid}
        toNextTrait={answersToNextTrait(questionOrder, new Set(answeredMap.keys()))}
        onBack={!viewingPattern && !isLocked && !allDone && previousAnsweredIndex() >= 0 ? handleBack : undefined}
        onFinishLater={handleFinishLater}
      />

      <div className="pt-14" style={entryStyle}>
        {viewingPattern && firstPattern ? (
          <PatternDetectedScreen
            record={firstPattern}
            isFirst={true}
            revealedCount={firstPattern.hueOffset + 1}
            onKeepGoing={handleKeepGoing}
            onReport={handleReport}
          />
        ) : isLocked ? (
          // Takes precedence over allDone too — most users will hit the 5-trait
          // cap well before question 120, so reaching "done" while still unpaid
          // should still show the lock/tease state, not a normal completion screen.
          <LockScreen
            revealedCount={completedFacets.length}
            onUnlock={handleUnlockClick}
            onViewReport={handleReport}
          />
        ) : allDone ? (
          <div className="min-h-[90vh] bg-cream flex flex-col items-center justify-center px-6 py-12">
            <div className="flex flex-col items-center w-full max-w-[380px]">
              <p className="font-sans text-[11.5px] text-muted text-center mb-3" style={{ letterSpacing: '0.02em' }}>
                {completedFacets.length} {completedFacets.length === 1 ? 'trait' : 'traits'} discovered
              </p>
              <p className="font-serif text-[24px] text-charcoal text-center leading-[1.4] mb-3">
                That&apos;s everything.
              </p>
              <p className="font-sans text-[13.5px] text-muted text-center leading-[1.6] mb-8">
                You&apos;ve answered all 120 questions. Your full pattern is mapped —
                see everything it found.
              </p>
              <button
                onClick={handleReport}
                className="w-full rounded-[10px] py-4 px-5 text-center"
                style={{ background: '#262420' }}
              >
                <span className="font-sans text-[15px] font-medium text-cream">View your report →</span>
              </button>
            </div>
          </div>
        ) : currentQuestion ? (
          <div style={{ opacity: questionOpacity, transition: 'opacity 0.35s ease' }}>
            <QuestionCard
              topOffset={56}
              key={currentIndex}
              questionNumber={currentIndex + 1}
              totalQuestions={TOTAL}
              question={currentQuestion.text}
              format="dot-scale"
              onNext={handleNext}
              initialAnswer={answeredMap.has(currentQuestion.id) ? String(answeredMap.get(currentQuestion.id)) : ''}
              centered={false}
              scaleLabels={['Very Inaccurate', 'Very Accurate']}
            />
          </div>
        ) : null}
      </div>

      {/* Subsequent-pattern toast */}
      {activeToast && (
        <PatternToast
          record={activeToast}
          revealedCount={activeToast.hueOffset + 1}
          revealCap={REVEAL_CAP}
          isPaid={isPaid}
          onDismiss={() => setActiveToast(null)}
          onSeeIt={() => {
            setOverlayFacet(activeToast.facet)
            setActiveToast(null)
          }}
        />
      )}

      {/* Full-screen overlay when user taps "See it" on a toast */}
      {overlayRecord && (
        <PatternOverlay
          record={overlayRecord}
          revealedCount={overlayRecord.hueOffset + 1}
          onClose={() => setOverlayFacet(null)}
          onReport={handleReport}
        />
      )}

      {showDevTools && !viewingPattern && !allDone && (
        <div className="fixed bottom-4 right-4 flex flex-col items-end gap-2">
          <button onClick={handleDevFullSession} className="font-sans text-[11px] text-muted/60 hover:text-muted underline">
            Dev: full session → report
          </button>
          <button onClick={handleDevSkip} className="font-sans text-[11px] text-muted/60 hover:text-muted underline">
            Dev: skip to pattern
          </button>
          <button onClick={handleDevPattern2} className="font-sans text-[11px] text-muted/60 hover:text-muted underline">
            Dev: add 2nd pattern
          </button>
          <button onClick={handleDevPattern3} className="font-sans text-[11px] text-muted/60 hover:text-muted underline">
            Dev: add 3rd pattern
          </button>
          <button onClick={handleDevPattern4} className="font-sans text-[11px] text-muted/60 hover:text-muted underline">
            Dev: add 4th pattern
          </button>
          <button onClick={handleDevPattern5} className="font-sans text-[11px] text-muted/60 hover:text-muted underline">
            Dev: add 5th pattern (triggers lock)
          </button>
        </div>
      )}

      <AuthModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        questionCount={answeredMap.size}
        leaving={modalLeaving}
        onSuccess={() => {}}
      />

      <PaywallModal
        isOpen={paywallOpen}
        onClose={() => { setPaywallOpen(false); setResumeSessionId(null) }}
        isAuthenticated={isAuthenticated}
        userId={userId}
        traitCount={completedFacets.length}
        initialView={paywallInitialView}
        resumeSessionId={resumeSessionId}
        onPaymentConfirmed={() => {
          fetchIsPaid(userId).then(setIsPaidState)
          setPaywallOpen(false)
          setResumeSessionId(null)
        }}
      />
    </>
  )
}
