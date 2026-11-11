'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { computeFacetScore, getTraitWord } from '@/lib/known/scoring'
import { type } from '@/lib/design/type'
import type { PatternContentEntry } from '@/lib/known/types'
import { generateRing1Copy, generateRelationshipInsight } from '@/app/actions/generatePatternCopy'
import { evidenceSentence, relationshipSignature, winningRelationships, type FiredRelationship } from '@/lib/known/relationships'
import { ring1ContentsAfter } from '@/lib/known/ring1Card'
import { facetAnswers } from '@/lib/known/ring1Evidence'
import { evidencePanelData } from '@/lib/known/evidencePanel'
import EvidenceDialog from '@/components/known/EvidenceDialog'
import { suggestNextBranch, suggestQualifyingBranches } from '@/lib/known/branchSuggestion'
import type { Branch, BranchSuggestion, QualifyingBranch } from '@/lib/known/branchSuggestion'
import { fetchIsPaid, isRevealCapped } from '@/lib/known/paywall'
import { createClient } from '@/lib/supabase/client'
import PaywallModal, { POST_AUTH_REOPEN_KEY } from '@/components/known/PaywallModal'
import AnimatedBlob from '@/components/known/AnimatedBlob'
import RelationshipsVisual from '@/components/known/RelationshipsVisual'
import EnergyFieldVisual from '@/components/known/EnergyFieldVisual'
import type { EnergyFieldItem } from '@/components/known/EnergyFieldVisual'
import WorkingStyleVisual from '@/components/known/WorkingStyleVisual'
import type { WorkingStyleAxisItem } from '@/components/known/WorkingStyleVisual'
import DirectionAccordion from '@/components/known/DirectionAccordion'
import type { DirectionAccordionItem } from '@/components/known/DirectionAccordion'
import type { WorkingStyleAxis } from '@/lib/known/workingStyleScoring'
import SiteNav, { NAV_H } from '@/components/known/SiteNav'
import SiteFooter from '@/components/known/SiteFooter'
import { TraitCarousel, domainNote, patternSubtitle } from '@/components/known/TraitCarousel'
import { FreeTraitCluster } from '@/components/known/report/FreeTraitCluster'
import { REPORT_CTA, REPORT_FREE_CLUSTER, REPORT_PAID_V2 } from '@/lib/known/reportFlags'
import { PaidFirstSection, mostPronounced, type ReportTrait } from '@/components/known/report/PaidFirstSection'
import { manageHref } from '@/lib/known/practicePicks'
import { branchInProgressFrom, nextBranchOrder, reportCta, type CtaAction } from '@/lib/known/reportCta'
import { ctaCopy } from '@/lib/known/reportCtaCopy'
import { ReportCtaBar, ReportCtaPanel, useCtaBarHidden } from '@/components/known/report/ReportCta'
import AuthModal from '@/components/known/AuthModal'
import { CLUSTER_COLOURS } from '@/lib/known/blobColour'
import { BRANCH_DISPLAY_NAMES, BRANCH_EXPLORE_LABELS, BRANCH_ROUTES, BranchSuggestionCard, ContinueRing1Card, PracticeCard, Ring1CompleteCard, SectionDivider, WhatsnextDivider } from '@/components/known/ReportSections'
import type { CarouselTrait } from '@/components/known/TraitCarousel'
import { domainOf, orderByStrength, traitStrength } from '@/lib/known/traitOrder'
import {
  FacetEntry, OrbitCondition, OrbitCluster, UnlockedContent, userCuratedHue,
} from '@/components/known/ReportVisuals'

// ── Local types ────────────────────────────────────────────────────────────────

interface SessionResponse { questionId: number; value: number; answeredAt: string }
interface PatternRecord { facet: string; traitWord: string; answeredAt: string }
interface StoredSession {
  questionOrder?: number[]
  responses?: SessionResponse[]
  patternShown?: PatternRecord
  revealedFacets?: string[]
  patternContents?: PatternContentEntry[]
  branchResponses?: { [branch: string]: { answers: unknown[]; completed?: boolean } | undefined }
  // Generated relationship insights, reused while `signature` (the
  // contributing facet:direction pairs) still matches. Failures never stored.
  relationshipInsights?: CachedInsight[]
}

interface CachedInsight { id: string; signature: string; text: string }

// Relationship insights: at most this many relationships per report (by
// rank), and attempts per signature per browser-tab session.
const MAX_INSIGHT_REQUESTS = 5
const MAX_INSIGHT_ATTEMPTS = 2
const INSIGHT_ATTEMPTS_KEY = 'known_relationship_insight_attempts'

function readInsightAttempts(): Record<string, number> {
  try { return JSON.parse(sessionStorage.getItem(INSIGHT_ATTEMPTS_KEY) ?? '{}') } catch { return {} }
}
function writeInsightAttempts(a: Record<string, number>) {
  try { sessionStorage.setItem(INSIGHT_ATTEMPTS_KEY, JSON.stringify(a)) } catch {}
}

// ── Design tokens ─────────────────────────────────────────────────────────────

const charcoalSoft = '#56534D'
const charcoal = '#262420'
const cream = '#F7F4ED'
const line = '#E5E1D5'


// ── Responsive CSS ────────────────────────────────────────────────────────────
// "Go deeper"/"Worth trying" side-by-side on narrow screens squeezes each
// card too narrow to read comfortably; the sticky bar's fixed height doesn't
// leave room for leftText to wrap on narrow screens, so the button gets
// pushed out of the bar. Both stack vertically below 560px.
const reportCSS = `
  .report-cards-row{display:flex;gap:12px;}
  .report-sticky-bar{
    position:fixed;bottom:0;left:0;right:0;min-height:64px;background:${cream};
    border-top:1px solid ${line};z-index:100;display:flex;align-items:center;
    justify-content:space-between;padding:14px 28px;gap:16px;
  }
  @media(max-width:560px){
    .report-cards-row{flex-direction:column;}
    .report-sticky-bar{flex-direction:column;align-items:flex-start;padding:16px 20px;gap:10px;}
    .report-sticky-bar .rsb-cta{width:100%;}
    .report-sticky-bar .rsb-cta button{width:100%;}
  }
`

// ── Loading / empty states ────────────────────────────────────────────────────

function PatternLoadingState({ traitWord, isLoading, failed = false, onRetry }: {
  traitWord: string
  isLoading: boolean
  // Ring 1 only: generating the card failed (after the server's own retry).
  failed?: boolean
  onRetry?: () => void
}) {
  return (
    <div style={{ textAlign: 'center', marginTop: 28 }}>
      <h2 style={{ ...type.traitWord, color: charcoal, margin: '0 0 12px' }}>
        {traitWord}
      </h2>
      <p style={{ ...type.body, color: charcoalSoft }}>
        {failed
          ? "We couldn't write this one just now. Your result is saved and we'll try again on your report."
          : isLoading ? 'Loading your pattern…' : 'Still loading your pattern. Try refreshing in a moment.'}
      </p>
      {failed && onRetry && (
        <button
          onClick={onRetry}
          style={{
            ...type.ui, marginTop: 14, padding: '9px 20px', minHeight: 44, borderRadius: 100, border: `1px solid ${line}`,
            background: 'white', color: charcoal, cursor: 'pointer',
          }}
        >
          Retry
        </button>
      )}
    </div>
  )
}

// ── Empty report state ───────────────────────────────────────────────────────
// Shown pre-first-reveal (zero interaction, or partial Ring 1 progress that
// hasn't produced a completed facet yet — `isUnlocked` doesn't distinguish the
// two, see report/page.tsx isUnlocked derivation). Deliberately not LockedCard:
// no dashed border, no padlock — there's nothing "locked" yet, just nothing there.
// Blobs use a fixed seed, not a user-derived one — there's no real data to seed from.

const EMPTY_STATE_SEED = 'known-empty-report'

function EmptyReportState() {
  return (
    <div style={{ textAlign: 'center', padding: '8px 0 4px' }}>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 2 }}>
        <AnimatedBlob seed={EMPTY_STATE_SEED} hueOffset={0} size={104} baseRadius={37} />
        <AnimatedBlob seed={EMPTY_STATE_SEED} hueOffset={1} size={148} baseRadius={52} />
        <AnimatedBlob seed={EMPTY_STATE_SEED} hueOffset={2} size={104} baseRadius={37} />
      </div>

      <h2 style={{ ...type.display3, color: charcoal, margin: '20px 0 10px' }}>
        This is where your patterns will live.
      </h2>

      <p style={{ ...type.body, color: charcoalSoft, maxWidth: 340, margin: '0 auto 26px' }}>
        Nothing&apos;s surfaced yet. It only takes a handful of honest answers to see the first one.
      </p>

      <Link href="/assessment">
        <button style={{
          background: charcoal, color: cream, borderRadius: 9999, border: 'none',
          ...type.ui, padding: '14px 28px', minHeight: 44, cursor: 'pointer',
        }}>
          Start the assessment
        </button>
      </Link>
    </div>
  )
}

// ── Sticky bottom bar ─────────────────────────────────────────────────────────

function StickyBar({ leftText, rightLabel, onSelect }: { leftText: string; rightLabel: string; onSelect: () => void }) {
  return (
    <div className="report-sticky-bar">
      <p style={{ ...type.body, color: charcoalSoft, margin: 0, flex: 1, minWidth: 0 }}>
        {leftText}
      </p>
      <div
        className="rsb-cta"
        onClick={onSelect}
        style={{
          flexShrink: 0,
          padding: 2,
          borderRadius: 100,
          background: 'linear-gradient(135deg, hsl(175,65%,55%), hsl(205,65%,60%), hsl(235,60%,65%), hsl(290,55%,60%), hsl(8,65%,60%), hsl(35,70%,58%))',
          backgroundSize: '300% 300%',
          animation: 'gradientRotate 4s ease infinite',
          boxShadow: '0 0 20px 2px hsla(175,65%,55%,0.25), 0 0 40px 4px hsla(205,65%,60%,0.15)',
          cursor: 'pointer',
        }}
      >
        <button style={{
          ...type.ui, color: charcoal,
          padding: '10px 20px', minHeight: 44, border: 'none', borderRadius: 100,
          background: cream, cursor: 'pointer',
        }}>
          {rightLabel}
        </button>
      </div>
    </div>
  )
}

// ── Section ordering ─────────────────────────────────────────────────────────
// Environment/Relationships/Energy sections render in completedAt order, not a
// fixed sequence — Ring 1 ("Who you are") is always first regardless, since it's
// foundational rather than one of the optional branches.

type OptionalBranchKey = 'environment' | 'relationships' | 'energy' | 'working_style' | 'direction'
type SectionKey = 'ring1' | OptionalBranchKey

// Every transition a user could actually hit. Ring 1 is always first, so ring1→X
// covers every possible "first completed branch"; the remaining 20 cover every
// ordered pair among the 5 optional branches — with 5 optional branches, at most
// 4 such transitions can ever occur in one report, so this is exhaustive.
const TRANSITION_BODY: Record<string, string> = {
  'ring1→environment':         "That's what's true on your own. The next part is about what's true around you.",
  'ring1→relationships':       "That's what's true on your own. This part is about what happens when someone else is in the room.",
  'ring1→energy':              "That's what's true on your own. This part is about what actually fuels you day to day.",
  'ring1→working_style':       "That's what's true on your own. This part is about how you actually work, not how you'd describe it.",
  'ring1→direction':           "That's what's true on your own. This part is about where those patterns might actually lead.",
  'environment→relationships': 'Conditions are one thing. This part is about what happens when someone else is in the room.',
  'environment→energy':        'Conditions are one thing. This part is about what actually fuels you day to day.',
  'environment→working_style': "Conditions are one thing. This part is about how you actually work, not how you'd describe it.",
  'environment→direction':     'Conditions are one thing. This part is about where those patterns might actually lead.',
  'relationships→environment': "That's what happens with people. This part is about what's true around you when no one else is in the room.",
  'relationships→energy':      "How you show up in relationships is shaped, in part, by what fuels you and what drains you.",
  'relationships→working_style': "That's what happens with people. This part is about how you actually work, not how you'd describe it.",
  'relationships→direction':   "That's what happens with people. This part is about where those patterns might actually lead.",
  'energy→environment':        'What fuels you is one layer. This part is about the conditions that bring out your best work.',
  'energy→relationships':      'What fuels you is one layer. This part is about what happens when someone else is in the room.',
  'energy→working_style':      "What fuels you is one layer. This part is about how you actually work, not how you'd describe it.",
  'energy→direction':          'What fuels you is one layer. This part is about where those patterns might actually lead.',
  'working_style→environment': "That's how you operate day to day. This part is about what's true around you when no one else is in the room.",
  'working_style→relationships': "That's how you operate day to day. This part is about what happens when someone else is in the room.",
  'working_style→energy':      "That's how you operate day to day. This part is about what actually fuels you day to day.",
  'working_style→direction':   "That's how you operate day to day. This part is about where those patterns might actually lead.",
  'direction→environment':     'Those are directions worth considering. This part is about what\'s true around you when no one else is in the room.',
  'direction→relationships':   'Those are directions worth considering. This part is about what happens when someone else is in the room.',
  'direction→energy':          'Those are directions worth considering. This part is about what actually fuels you day to day.',
  'direction→working_style':   "Those are directions worth considering. This part is about how you actually work, not how you'd describe it.",
}

function SectionTransition({ from, to }: { from: SectionKey; to: SectionKey }) {
  return (
    // No marker: the next section's own label already names where you are.
    <SectionDivider body={TRANSITION_BODY[`${from}→${to}`] ?? ''} />
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ReportPage() {
  const router = useRouter()
  const [facets, setFacets] = useState<FacetEntry[]>([])
  const [totalAnswered, setTotalAnswered] = useState(0)
  const [ring1Complete, setRing1Complete] = useState(false)
  // activeIdx is a position in strength order (strongest first), not an index into facets.
  const [activeIdx, setActiveIdx] = useState(0)
  const [facetScores, setFacetScores] = useState<Record<string, number | null>>({})
  // The browser's own answers (known_session.responses), for the evidence
  // panel: the same answers each card's request took its evidence from.
  const [responseMap, setResponseMap] = useState<Map<number, number>>(new Map())

  // Paywall — see lib/known/paywall.ts. isPaid is read from Supabase
  // (public.users, written only by the Stripe webhook).
  const [isPaid, setIsPaidState] = useState(false)
  // "Add to practice" picks from the paid redesign; the practice link opens Manage with them.
  const [practicePicks, setPracticePicks] = useState<string[]>([])
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  // NEXT_PUBLIC_REPORT_CTA: a started, unfinished branch; the sign-in the
  // bar's practice button opens when signed out; what the bar watches.
  const [branchInProgress, setBranchInProgress] = useState<Branch | null>(null)
  const [ctaAuthOpen, setCtaAuthOpen] = useState(false)
  const firstSectionRef = useRef<HTMLElement>(null)
  const ctaPanelRef = useRef<HTMLElement>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [paywallOpen, setPaywallOpen] = useState(false)
  const [paywallInitialView, setPaywallInitialView] = useState<'payment' | 'checkout'>('payment')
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
  const [envEntry, setEnvEntry] = useState<PatternContentEntry | null>(null)
  const [activeEnvIdx, setActiveEnvIdx] = useState(0)
  const [relEntry, setRelEntry] = useState<PatternContentEntry | null>(null)
  const [energyEntry, setEnergyEntry] = useState<PatternContentEntry | null>(null)
  const [wsEntry, setWsEntry] = useState<PatternContentEntry | null>(null)
  const [dirEntry, setDirEntry] = useState<PatternContentEntry | null>(null)
  const [ring1Entries, setRing1Entries] = useState<PatternContentEntry[]>([])
  const [relInsights, setRelInsights] = useState<CachedInsight[]>([])
  const relRequestedRef = useRef(new Set<string>())

  const [entryCream, setEntryCream] = useState(0)

  useLayoutEffect(() => {
    if (sessionStorage.getItem('known_from') !== 'pattern') return
    sessionStorage.removeItem('known_from')
    setEntryCream(1)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => { setEntryCream(0) })
    })
  }, [])

  useEffect(() => {
    const raw = localStorage.getItem('known_session')
    if (!raw) return

    let session: StoredSession
    try { session = JSON.parse(raw) } catch { return }

    const responses = Array.isArray(session.responses) ? session.responses : []
    const answeredMap = new Map<number, number>(responses.map((r) => [r.questionId, r.value]))
    setResponseMap(answeredMap)
    const total = responses.length
    setTotalAnswered(total)
    setRing1Complete(total >= 120)
    setBranchInProgress(branchInProgressFrom(session.branchResponses, Object.keys(BRANCH_ROUTES) as Branch[]))

    const pcArray = Array.isArray(session.patternContents) ? session.patternContents : []
    const envPc    = pcArray.find(e => e.branch === 'environment')    ?? null
    const relPc    = pcArray.find(e => e.branch === 'relationships')   ?? null
    const energyPc = pcArray.find(e => e.branch === 'energy')          ?? null
    const wsPc     = pcArray.find(e => e.branch === 'working_style')   ?? null
    const dirPc    = pcArray.find(e => e.branch === 'direction')       ?? null
    const ring1Pcs = pcArray.filter(e => !['environment', 'relationships', 'energy', 'working_style', 'direction'].includes(e.branch ?? ''))
    setEnvEntry(envPc)
    setRelEntry(relPc)
    setEnergyEntry(energyPc)
    setWsEntry(wsPc)
    setDirEntry(dirPc)
    setRing1Entries(ring1Pcs)
    setRelInsights(Array.isArray(session.relationshipInsights) ? session.relationshipInsights : [])

    let facetNames: string[] = []
    if (ring1Pcs.length > 0) {
      facetNames = ring1Pcs.map((e) => e.facet)
    } else if (Array.isArray(session.revealedFacets) && session.revealedFacets.length > 0) {
      facetNames = session.revealedFacets
    } else if (session.patternShown) {
      facetNames = [session.patternShown.facet]
    }

    if (facetNames.length === 0) return

    const pcByFacet = new Map(ring1Pcs.map((e) => [e.facet, e]))

    const initial: FacetEntry[] = facetNames.map((facet, idx) => {
      const pc = pcByFacet.get(facet)
      const score = computeFacetScore(facet, answeredMap) ?? 3.0
      const traitWord =
        pc?.traitWord ||
        (session.patternShown?.facet === facet ? session.patternShown!.traitWord : getTraitWord(facet, score))
      return { facet, traitWord, hueOffset: idx, content: pc?.content ?? null }
    })
    setFacets(initial)
    setFacetScores(Object.fromEntries(facetNames.map((f) => [f, computeFacetScore(f, answeredMap)])))
  }, [])

  // Generate content for any ring-1 facets that arrived with null content
  // (dev-shortcut path, or user left assessment before AI finished).
  const contentFetchRef = useRef(new Set<string>())

  // ── Relationship insights ───────────────────────────────────────────────
  // Revealed Ring 1 traits (patternContents entries without a branch) with
  // their stored direction; the engine decides which relationships fire and
  // which one each trait shows.
  const relWinners = useMemo(
    () => winningRelationships(
      ring1Entries.map((e) => ({ facet: e.facet, traitWord: e.traitWord, direction: e.scoreDirection, score: facetScores[e.facet] })),
      MAX_INSIGHT_REQUESTS
    ),
    [ring1Entries, facetScores]
  )
  useEffect(() => {
    const unique = Array.from(new Map(Array.from(relWinners.values()).map((r) => [r.id, r])).values())
      .sort((a, b) => a.rank - b.rank)
    const attempts = readInsightAttempts()
    for (const rel of unique) {
      const signature = relationshipSignature(rel)
      if (relInsights.some((c) => c.id === rel.id && c.signature === signature)) continue
      const key = `${rel.id}|${signature}`
      if ((attempts[key] ?? 0) >= MAX_INSIGHT_ATTEMPTS || relRequestedRef.current.has(key)) continue
      relRequestedRef.current.add(key)
      attempts[key] = (attempts[key] ?? 0) + 1
      generateRelationshipInsight(rel.id, rel.signals.map(({ facet, direction, traitWord }) => ({ facet, direction, traitWord })))
        .then(({ insight }) => {
          if (!insight) return
          const entry: CachedInsight = { id: rel.id, signature, text: insight }
          setRelInsights((prev) => [...prev.filter((c) => c.id !== rel.id), entry])
          try {
            const s: StoredSession = JSON.parse(localStorage.getItem('known_session') ?? '{}')
            const list = Array.isArray(s.relationshipInsights) ? s.relationshipInsights : []
            localStorage.setItem('known_session', JSON.stringify({ ...s, relationshipInsights: [...list.filter((c) => c.id !== rel.id), entry] }))
          } catch {}
        })
        .catch(() => {})
    }
    writeInsightAttempts(attempts)
    // relInsights is read for the cache check only; requests are keyed by
    // relRequestedRef, so a new cached entry doesn't re-run anything.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [relWinners])
  useEffect(() => {
    const needsContent = facets.filter(f => f.content === null && !f.copyFailed && !contentFetchRef.current.has(f.facet))
    if (needsContent.length === 0) return

    const raw = localStorage.getItem('known_session')
    if (!raw) return
    let session: StoredSession
    try { session = JSON.parse(raw) } catch { return }

    const responses = Array.isArray(session.responses) ? session.responses : []
    const answeredMap = new Map<number, number>(responses.map((r) => [r.questionId, r.value]))
    const assessmentId = localStorage.getItem('known_pending_session_id')

    for (const entry of needsContent) {
      contentFetchRef.current.add(entry.facet)
      const score = computeFacetScore(entry.facet, answeredMap) ?? 3.0
      const dir: 'high' | 'mid' | 'low' = score >= 3.5 ? 'high' : score >= 2.5 ? 'mid' : 'low'

      // On failure nothing is saved; the card shows a neutral line with Retry.
      const markFailed = () =>
        setFacets((prev) => prev.map((f) => f.facet === entry.facet ? { ...f, copyFailed: true } : f))
      generateRing1Copy(entry.facet, entry.traitWord, dir, assessmentId, facetAnswers(entry.facet, answeredMap))
        .then(({ content }) => {
          // Persist so future page loads don't regenerate — real content only.
          const s: StoredSession = JSON.parse(localStorage.getItem('known_session') ?? '{}')
          const pcs = Array.isArray(s.patternContents) ? s.patternContents : []
          const patternContents = ring1ContentsAfter(pcs, { facet: entry.facet, traitWord: entry.traitWord, scoreDirection: dir }, content)
          if (!content || !patternContents) return markFailed()
          setFacets((prev) => prev.map((f) => f.facet === entry.facet ? { ...f, content } : f))
          localStorage.setItem('known_session', JSON.stringify({ ...s, patternContents }))
        })
        .catch(markFailed)
    }
  }, [facets])

  // Clears the failure so the effect above generates this card again.
  function retryCopy(facet: string) {
    contentFetchRef.current.delete(facet)
    setFacets((prev) => prev.map((f) => f.facet === facet ? { ...f, copyFailed: false } : f))
  }

  const isUnlocked = facets.length > 0
  // Strongest first: distance from the middle of the answer scale, ties in
  // reveal order. Keyed on facet names so content arriving later doesn't
  // reshuffle or rebuild the strip.
  const facetKey = facets.map((f) => `${f.facet}:${f.traitWord}`).join('|')
  const strengthOrder = useMemo(
    () => orderByStrength(facets, (f) => traitStrength(facetScores[f.facet])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [facetKey, facetScores],
  )
  const carouselTraits: CarouselTrait[] = useMemo(
    () => strengthOrder.map((i) => {
      const f = facets[i]
      return {
        key: f.facet,
        traitWord: f.traitWord,
        hue: userCuratedHue(`ring1-pattern-${f.traitWord.toLowerCase()}`, f.hueOffset),
        // No cluster grouping for free users (the carousel links same-cluster traits).
        domain: isPaid ? domainOf(f.facet) : null,
      }
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [strengthOrder, isPaid],
  )
  const safeIdx = Math.min(activeIdx, Math.max(0, facets.length - 1))
  const activeFacet = facets[strengthOrder[safeIdx]] ?? null
  const hasContent = facets[0]?.content != null
  // The selected trait's insight, when its relationship has a cached text
  // for the current signals; the evidence sentence is built in code.
  const activeRel: FiredRelationship | undefined = activeFacet ? relWinners.get(activeFacet.facet) : undefined
  const activeInsightText = activeRel
    ? relInsights.find((c) => c.id === activeRel.id && c.signature === relationshipSignature(activeRel))?.text
    : undefined
  const activeInsight = activeRel && activeInsightText ? `${activeInsightText} ${evidenceSentence(activeRel)}` : undefined

  const activeHue = activeFacet
    ? userCuratedHue(`ring1-pattern-${activeFacet.traitWord.toLowerCase()}`, activeFacet.hueOffset)
    : 8

  // "See what this is based on" for the selected trait. Direction: the one the card was
  // written for (stored with it); otherwise from the score, same cut-offs.
  // Answers only for a card in the current format (body), whose request
  // carried them; older cards and never-sent facets show no answers.
  const activeEvidence = (() => {
    if (!activeFacet?.content) return null
    const stored = ring1Entries.find((e) => e.facet === activeFacet.facet)?.scoreDirection
    const score = facetScores[activeFacet.facet]
    const direction = stored ?? (score == null ? null : score >= 3.5 ? 'high' : score >= 2.5 ? 'mid' : 'low')
    if (!direction) return null
    return evidencePanelData(activeFacet.facet, direction, responseMap, !!activeFacet.content.body)
  })()

  // Paid redesign (NEXT_PUBLIC_REPORT_PAID_V2): every revealed trait with its
  // cluster colour, strength, direction and card; the fired relationships.
  const paidTraits: ReportTrait[] = facets.map((f) => {
    const score = facetScores[f.facet] ?? 3
    const cluster = domainOf(f.facet) ?? 'Neuroticism'
    const stored = ring1Entries.find((e) => e.facet === f.facet)?.scoreDirection
    return {
      facet: f.facet, word: f.traitWord, cluster, score, strength: traitStrength(score), revealIndex: f.hueOffset,
      direction: stored ?? (score >= 3.5 ? 'high' : score >= 2.5 ? 'mid' : 'low'),
      colour: CLUSTER_COLOURS[cluster], content: f.content,
    }
  })
  const firedRelationships = Array.from(new Map(Array.from(relWinners.values()).map((r) => [r.id, r])).values())

  // The selected trait's card, under either visual.
  const strengthByKey = Object.fromEntries(facets.map((f) => [f.facet, traitStrength(facetScores[f.facet])]))
  const activeCard = (
    <div style={{ marginTop: 12 }}>
      {activeFacet?.content ? (
        <UnlockedContent
          traitWord={activeFacet.traitWord}
          content={activeFacet.content}
          hue={activeHue}
          subtitle={patternSubtitle(activeFacet.hueOffset)}
          // Free users see no cluster language (and the cluster names are not final).
          subtitleNote={isPaid ? domainNote(domainOf(activeFacet.facet)) ?? undefined : undefined}
          source={null}
          variant="ring1"
          insight={activeInsight}
          evidence={<EvidenceDialog key={activeFacet.facet} data={activeEvidence} />}
        />
      ) : (
        <PatternLoadingState
          traitWord={activeFacet?.traitWord ?? ''}
          isLoading={true}
          failed={activeFacet?.copyFailed}
          onRetry={() => activeFacet && retryCopy(activeFacet.facet)}
        />
      )}
    </div>
  )

  const completedBranches: Branch[] = [
    ...(envEntry    ? ['environment'   as Branch] : []),
    ...(relEntry    ? ['relationships' as Branch] : []),
    ...(energyEntry ? ['energy'        as Branch] : []),
    ...(wsEntry     ? ['working_style' as Branch] : []),
    ...(dirEntry    ? ['direction'     as Branch] : []),
  ]
  const ring1ForEngine = ring1Entries.map(e => ({
    facet: e.facet,
    traitWord: e.traitWord,
    scoreDirection: e.scoreDirection,
    branch: 'ring1' as const,
    content: e.content,
  }))
  const suggestion: BranchSuggestion | null = isUnlocked
    ? suggestNextBranch(ring1ForEngine, completedBranches)
    : null

  // All uncompleted branches clearing the confidence bar, ranked — not just the
  // single top pick. Falls back to the single `suggestion` above when nothing
  // qualifies yet (early on, with too little Ring 1 signal), so there's still
  // always something to point at rather than nothing.
  const qualifyingBranches: QualifyingBranch[] = isUnlocked
    ? suggestQualifyingBranches(ring1ForEngine, completedBranches)
    : []

  const isLocked = isRevealCapped(ring1Entries.length, isPaid)

  // Any branch-start or continue-Ring-1 CTA on this page routes through here.
  // Below the lock, it's a normal navigation; at/past it, PaywallModal opens —
  // it decides internally whether to show its login step first.
  function handleGatedNav(href: string) {
    // TEMPORARY — diagnosing a production report of the sticky bar bypassing
    // the paywall for an authenticated, unpaid user. Remove once resolved.
    console.log('[handleGatedNav] href:', href, 'isLocked:', isLocked, 'isPaid:', isPaid, 'isAuthenticated:', isAuthenticated, 'ring1Entries.length:', ring1Entries.length)
    if (!isLocked) {
      router.push(href)
      return
    }
    setPaywallOpen(true)
  }

  // Optional branches, ordered by when the user actually completed them — not a
  // fixed Environment→Relationships→Energy sequence. Missing completedAt (shouldn't
  // happen for new entries, but guards old/dev-shortcut data) sorts first rather
  // than crashing.
  const orderedOptionalBranches: { key: OptionalBranchKey; entry: PatternContentEntry }[] = [
    ...(envEntry    ? [{ key: 'environment'   as const, entry: envEntry }]    : []),
    ...(relEntry    ? [{ key: 'relationships' as const, entry: relEntry }]    : []),
    ...(energyEntry ? [{ key: 'energy'        as const, entry: energyEntry }] : []),
    ...(wsEntry     ? [{ key: 'working_style' as const, entry: wsEntry }]     : []),
    ...(dirEntry    ? [{ key: 'direction'     as const, entry: dirEntry }]    : []),
  ].sort((a, b) => (a.entry.completedAt ?? '').localeCompare(b.entry.completedAt ?? ''))

  const sections: SectionKey[] = ['ring1', ...orderedOptionalBranches.map(b => b.key)]

  const nextBranchLabel = suggestion ? BRANCH_DISPLAY_NAMES[suggestion.branch] : undefined
  const nextBranchHref  = suggestion ? BRANCH_ROUTES[suggestion.branch]        : undefined

  // One label for the suggested branch everywhere on the page (bar and card).
  const paidExplore = (b: Branch) => (REPORT_CTA ? BRANCH_EXPLORE_LABELS[b] : undefined)
  const branchButtonLabel = suggestion
    ? `${isPaid ? paidExplore(suggestion.branch) ?? `Start ${nextBranchLabel}` : `Unlock ${nextBranchLabel}`} →`
    : ''
  const stickyBar: { leftText: string; rightLabel: string; onSelect: () => void } | null =
    !isUnlocked || suggestion === null
      ? null
      : ring1Complete
      ? { leftText: suggestion.reason, rightLabel: branchButtonLabel, onSelect: () => handleGatedNav(nextBranchHref!) }
      : suggestion.isTargeted
      ? { leftText: suggestion.reason, rightLabel: branchButtonLabel, onSelect: () => handleGatedNav(nextBranchHref!) }
      : { leftText: "There's more underneath this.", rightLabel: 'Keep discovering →', onSelect: () => handleGatedNav('/assessment') }

  // ── Next step: closing panel and sticky bar (NEXT_PUBLIC_REPORT_CTA) ─────────
  // The suggested branch first, then every other branch not done yet, so a
  // paid user can always choose where to go next.
  const ctaRanked = nextBranchOrder(qualifyingBranches.map((b) => b.branch), suggestion?.branch ?? null, completedBranches, Object.keys(BRANCH_ROUTES) as Branch[])
  const ctaSuggestionFacets = qualifyingBranches[0]?.contributingFacets ?? suggestion?.contributingFacets ?? []
  const cta = reportCta({
    isSample: false,
    isPaid,
    revealed: facets.length,
    ring1Complete,
    branchInProgress: branchInProgress && !completedBranches.includes(branchInProgress) ? branchInProgress : null,
    suggestion: ctaRanked[0] ?? null,
    otherBranches: ctaRanked.slice(1),
    exploreLabel: (b) => BRANCH_EXPLORE_LABELS[b],
  })
  const ctaText = ctaCopy(cta, {
    answered: totalAnswered,
    revealed: facets.length,
    suggestionWords: ctaSuggestionFacets.map((f) => ring1Entries.find((e) => e.facet === f)?.traitWord).filter((w): w is string => !!w).slice(0, 2),
  })
  const practiceHref = REPORT_PAID_V2 && isPaid && isAuthenticated ? manageHref(practicePicks, mostPronounced(paidTraits).map((t) => t.facet)) : '/practice'
  function handleCta(a: CtaAction) {
    switch (a.kind) {
      case 'start': router.push('/onboarding'); return
      case 'continue': handleGatedNav(a.branch ? BRANCH_ROUTES[a.branch] : '/assessment'); return
      case 'unlock': setPaywallOpen(true); return
      case 'explore': handleGatedNav(BRANCH_ROUTES[a.branch]); return
      case 'practice': if (isAuthenticated) router.push(practiceHref); else setCtaAuthOpen(true); return
    }
  }
  const ctaBarHidden = useCtaBarHidden(firstSectionRef, ctaPanelRef, paywallOpen || ctaAuthOpen)

  // ── Optional-branch section content ──────────────────────────────────────────
  // Each is only ever called for a branch that's actually in orderedOptionalBranches
  // (i.e. already completed), so there's no "locked" fallback to render here.

  function renderEnvironmentSection() {
    if (!envEntry) return null
    const envHue = userCuratedHue(`env-pattern-${envEntry.traitWord.toLowerCase().replace(/\s+/g, '-')}`, 0)
    // Derive orbit conditions from stored strongConditions; fall back to single-item
    // for older entries that don't have strongConditions stored
    const envConditions: OrbitCondition[] = envEntry.strongConditions?.map(sc => ({
      traitWord: sc.traitWord,
      hue: userCuratedHue(`env-pattern-${sc.traitWord.toLowerCase().replace(/\s+/g, '-')}`, 0),
    })) ?? [{ traitWord: envEntry.traitWord, hue: envHue }]

    return (
      <section style={{ textAlign: 'center' }}>
        <p style={{ ...type.meta, marginBottom: 6, textAlign: 'center' }}>
          Where you thrive
        </p>
        <OrbitCluster
          conditions={envConditions}
          primaryTraitWord={envEntry.traitWord}
          primaryHue={envHue}
          activeIdx={activeEnvIdx}
          onSelect={setActiveEnvIdx}
        />
        <div style={{ marginTop: 20 }}>
          {envEntry.content ? (
            <UnlockedContent
              traitWord={envEntry.traitWord}
              content={envEntry.content}
              hue={envHue}
              subtitle="Your environment pattern"
              source="From your environment branch"
            />
          ) : (
            <PatternLoadingState traitWord={envEntry.traitWord} isLoading={true} />
          )}
        </div>
      </section>
    )
  }

  function renderRelationshipsSection() {
    if (!relEntry) return null
    const relHue = userCuratedHue(`rel-pattern-${relEntry.traitWord.toLowerCase()}`, 0)

    return (
      <section style={{ textAlign: 'center' }}>
        <p style={{ ...type.meta, marginBottom: 6, textAlign: 'center' }}>
          How I connect
        </p>
        <div style={{ width: '100%', maxWidth: 400, margin: '8px auto 0' }}>
          <RelationshipsVisual
            traitWord={relEntry.traitWord}
            partnerDistance={relEntry.dimensionScores?.partnerDistance ?? 0.5}
            hue={relHue}
          />
        </div>
        <div style={{ marginTop: 20 }}>
          {relEntry.content ? (
            <UnlockedContent
              traitWord={relEntry.traitWord}
              content={relEntry.content}
              hue={relHue}
              subtitle="Your relationships pattern"
              source="From your relationships branch"
            />
          ) : (
            <PatternLoadingState traitWord={relEntry.traitWord} isLoading={true} />
          )}
        </div>
      </section>
    )
  }

  function renderEnergySection() {
    if (!energyEntry) return null
    const fuels  = energyEntry.strongConditions?.filter(c => c.label === 'fuel')  ?? []
    const drains = energyEntry.strongConditions?.filter(c => c.label === 'drain') ?? []
    // Order matches EnergyFieldVisual's fixed layout: top fuel, second fuel, top drain, second drain.
    const fieldItems: EnergyFieldItem[] = [
      { label: fuels[0]?.traitWord  ?? '', side: 'fuel',  score: fuels[0]?.score  ?? 3, quote: fuels[0]?.quote  ?? '', evidence: fuels[0]?.evidence  ?? '' },
      { label: fuels[1]?.traitWord  ?? '', side: 'fuel',  score: fuels[1]?.score  ?? 3, quote: fuels[1]?.quote  ?? '', evidence: fuels[1]?.evidence  ?? '' },
      { label: drains[0]?.traitWord ?? '', side: 'drain', score: drains[0]?.score ?? 3, quote: drains[0]?.quote ?? '', evidence: drains[0]?.evidence ?? '' },
      { label: drains[1]?.traitWord ?? '', side: 'drain', score: drains[1]?.score ?? 3, quote: drains[1]?.quote ?? '', evidence: drains[1]?.evidence ?? '' },
    ]

    return (
      <section style={{ textAlign: 'center' }}>
        <p style={{ ...type.meta, marginBottom: 6, textAlign: 'center' }}>
          Your energy
        </p>
        {energyEntry.content ? (
          <>
            <div style={{ marginTop: 8 }}>
              <EnergyFieldVisual items={fieldItems} />
            </div>
            <div style={{ marginTop: 28 }}>
              <UnlockedContent
                traitWord={energyEntry.traitWord}
                content={energyEntry.content}
                hue={145}
                subtitle="Your energy pattern"
                source="From your energy branch"
                hideQuote
              />
            </div>
          </>
        ) : (
          <PatternLoadingState traitWord={energyEntry.traitWord} isLoading={true} />
        )}
      </section>
    )
  }

  function renderWorkingStyleSection() {
    if (!wsEntry) return null
    const axisItems: WorkingStyleAxisItem[] = (wsEntry.strongConditions ?? []).map((c) => ({
      axis:     c.label as WorkingStyleAxis,
      position: c.score,
      quote:    c.quote    ?? '',
      evidence: c.evidence ?? '',
    }))

    return (
      <section style={{ textAlign: 'center' }}>
        <p style={{ ...type.meta, marginBottom: 6, textAlign: 'center' }}>
          How I work
        </p>
        {wsEntry.content ? (
          <>
            <div style={{ marginTop: 8 }}>
              <WorkingStyleVisual items={axisItems} />
            </div>
            <div style={{ marginTop: 28 }}>
              <UnlockedContent
                traitWord={wsEntry.traitWord}
                content={wsEntry.content}
                hue={235}
                subtitle="Your working style pattern"
                source="From your working style branch"
                hideQuote
              />
            </div>
          </>
        ) : (
          <PatternLoadingState traitWord={wsEntry.traitWord} isLoading={true} />
        )}
      </section>
    )
  }

  function renderDirectionSection() {
    if (!dirEntry) return null
    const items: DirectionAccordionItem[] = (dirEntry.strongConditions ?? []).map((c, i) => ({
      tier:    i === 0 ? 'Closest match' : 'Worth exploring',
      word:    c.word ?? c.traitWord,
      summary: c.quote ?? '',
      body:    c.evidence ?? '',
    }))

    return (
      <section style={{ textAlign: 'center' }}>
        <p style={{ ...type.meta, marginBottom: 6, textAlign: 'center' }}>
          Where this might lead
        </p>
        {dirEntry.content ? (
          <div style={{ marginTop: 20 }}>
            <DirectionAccordion items={items} />
          </div>
        ) : (
          <PatternLoadingState traitWord={dirEntry.traitWord} isLoading={true} />
        )}
      </section>
    )
  }

  const SECTION_RENDERERS: Record<OptionalBranchKey, () => JSX.Element | null> = {
    environment:   renderEnvironmentSection,
    relationships: renderRelationshipsSection,
    energy:        renderEnergySection,
    working_style: renderWorkingStyleSection,
    direction:     renderDirectionSection,
  }

  return (
    <>
      {/* Entry cream overlay for transition 3 */}
      <div style={{
        position: 'fixed', inset: 0, zIndex: 2000,
        background: '#F5F2EB',
        opacity: entryCream,
        pointerEvents: 'none',
        transition: entryCream === 1 ? 'none' : 'opacity 0.6s ease',
      }} />

      <style dangerouslySetInnerHTML={{ __html: reportCSS }} />
      <SiteNav />
      {REPORT_CTA
        ? hasContent && <ReportCtaBar cta={cta} copy={ctaText} onAction={handleCta} hidden={ctaBarHidden} />
        : stickyBar && <StickyBar {...stickyBar} />}

      <div style={{ background: cream, minHeight: '100vh', paddingTop: NAV_H }}>
        <div style={{ maxWidth: 560, margin: '0 auto', padding: '0 22px 64px' }}>

          {/* ── Intro ─────────────────────────────────────── */}
          <div style={{ padding: '36px 0 30px', textAlign: 'center' }}>
            <p style={{ ...type.meta, marginBottom: 12 }}>
              Your report
            </p>
            <h1 style={{ ...type.display2, color: charcoal, margin: '0 0 12px' }}>
              Everything found so far.
            </h1>
            <p style={{ ...type.body, color: charcoalSoft, maxWidth: 380, margin: '0 auto' }}>
              All patterns surface here as you explore.
            </p>
          </div>

          {/* ── Branch 1: Who you are (always first) ─────────── */}
          <section ref={firstSectionRef} style={{ textAlign: 'center' }}>
            {/* The paid design's Showing menu already names the section, so the label is left out there. */}
            {isUnlocked && !(REPORT_PAID_V2 && isPaid) && (
              <p style={{ ...type.meta, marginBottom: 6, textAlign: 'center' }}>
              Who you are
            </p>
            )}

            {isUnlocked ? (
              <>
                {REPORT_PAID_V2 && isPaid ? (
                  <PaidFirstSection
                    traits={paidTraits}
                    responses={responseMap}
                    relationships={firedRelationships}
                    insightFor={(r) => relInsights.find((c) => c.id === r.id && c.signature === relationshipSignature(r))?.text}
                    onPicksChange={setPracticePicks}
                    renderPending={(t) => {
                      const f = facets.find((x) => x.facet === t.facet)
                      return <PatternLoadingState traitWord={t.word} isLoading={true} failed={f?.copyFailed} onRetry={() => retryCopy(t.facet)} />
                    }}
                  />
                ) : REPORT_FREE_CLUSTER && !isPaid ? (
                  <FreeTraitCluster traits={carouselTraits} strengths={strengthByKey} activeIdx={safeIdx} onSelect={setActiveIdx}>
                    {activeCard}
                  </FreeTraitCluster>
                ) : (
                  <TraitCarousel traits={carouselTraits} activeIdx={safeIdx} onSelect={setActiveIdx}>
                    {activeCard}
                  </TraitCarousel>
                )}
              </>
            ) : (
              <EmptyReportState />
            )}
          </section>

          {/* ── Optional branches, in the order the user actually completed them ── */}
          {isUnlocked && orderedOptionalBranches.map((b, i) => (
            <Fragment key={b.key}>
              <SectionTransition from={sections[i]} to={sections[i + 1]} />
              {SECTION_RENDERERS[b.key]()}
            </Fragment>
          ))}

          {/* ── What's next: trails whichever section was completed most recently ── */}
          {hasContent && REPORT_CTA && (
            <>
              <SectionDivider marker="What's next" />
              {cta.state !== 'paid-done' && (
                <PracticeCard isAuthenticated={isAuthenticated} href={practiceHref === '/practice' ? undefined : practiceHref} label="Go to your practice" />
              )}
              <ReportCtaPanel cta={cta} copy={ctaText} onAction={handleCta} panelRef={ctaPanelRef} />
              <AuthModal isOpen={ctaAuthOpen} onClose={() => setCtaAuthOpen(false)} onSuccess={() => setCtaAuthOpen(false)} context="save-progress" returnPath="/practice" />
            </>
          )}
          {hasContent && !REPORT_CTA && (
            <>
              <WhatsnextDivider />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <PracticeCard isAuthenticated={isAuthenticated} href={REPORT_PAID_V2 && isPaid && isAuthenticated ? manageHref(practicePicks, mostPronounced(paidTraits).map((t) => t.facet)) : undefined} />

                {ring1Complete ? (
                  <Ring1CompleteCard />
                ) : (
                  <ContinueRing1Card totalAnswered={totalAnswered} onContinue={() => handleGatedNav('/assessment')} />
                )}

                {qualifyingBranches.length > 0 ? (
                  <BranchSuggestionCard
                    branchLabel={BRANCH_DISPLAY_NAMES[qualifyingBranches[0].branch]}
                    reason={qualifyingBranches[0].reason}
                    extraBranchLabels={qualifyingBranches.slice(1).map((b) => BRANCH_DISPLAY_NAMES[b.branch])}
                    isPaid={isPaid}
                    paidActionLabel={paidExplore(qualifyingBranches[0].branch)}
                    onSelect={() => handleGatedNav(BRANCH_ROUTES[qualifyingBranches[0].branch])}
                  />
                ) : (
                  suggestion && nextBranchLabel && nextBranchHref && (suggestion.isTargeted || ring1Complete) && (
                    <BranchSuggestionCard
                      branchLabel={nextBranchLabel}
                      onSelect={() => handleGatedNav(nextBranchHref)}
                      reason={suggestion.reason}
                      isPaid={isPaid}
                      paidActionLabel={paidExplore(suggestion.branch)}
                    />
                  )
                )}
              </div>
            </>
          )}

          {/* ── Report footer note ─────────────────────── */}
          <div style={{ marginTop: 64, paddingTop: 28, borderTop: `1px solid ${line}`, textAlign: 'center' }}>
            <p style={{ ...type.meta }}>
              A living report. It grows as you keep exploring.
            </p>
          </div>

        </div>
      </div>
      <SiteFooter />

      <PaywallModal
        isOpen={paywallOpen}
        onClose={() => { setPaywallOpen(false); setResumeSessionId(null) }}
        isAuthenticated={isAuthenticated}
        userId={userId}
        traitCount={ring1Entries.length}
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
