'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { facetDisplayLabel } from '@/lib/known/miniAssessmentScoring'
import { listWords, practiceName, readReportTraits, traitEndsLine } from '@/lib/known/practiceLabel'
import ManageRow from '@/components/known/practice/ManageRow'
import { activateFacet, deactivateFacet } from '@/lib/known/facetActivationClient'
import { activeActivations, fetchPracticeData, isActive, type PracticeData } from '@/lib/known/practiceData'
import { type } from '@/lib/design/type'
import { REPORT_PAID_V2 } from '@/lib/known/reportFlags'
import { ACTIVE_FACET_CAP } from '@/lib/known/practiceConfig'
import { writePicks, type PickSource } from '@/lib/known/practicePicks'
import { PRACTICE_DAILY } from '@/lib/known/practiceFlags'

interface ManageRow {
  facetId: string
  activationId: string | null
  active: boolean
  directional: boolean
  sourceLabel: string
}

// Deliberately the FULL set of facets the user has ever activated (active or
// not) union everything they've revealed — wider than Practice home's
// "Also noticed" list (see lib/known/practiceData.ts's candidateFacetIds
// header). A facet activated via the mini-assessment and later deactivated
// never earns a user_facet_reveals row, so it would otherwise vanish
// entirely — Manage is where it stays reachable.
function buildManageRows(data: PracticeData): ManageRow[] {
  const byFacetId = new Map(data.activations.map((a) => [a.facet_id, a]))
  const facetIds = new Set<string>([...Array.from(byFacetId.keys()), ...Array.from(data.revealedFacetIds)])

  const rows: ManageRow[] = Array.from(facetIds).map((facetId) => {
    const activation = byFacetId.get(facetId)
    if (!activation) {
      return { facetId, activationId: null, active: false, directional: false, sourceLabel: 'Base assessment' }
    }
    return {
      facetId,
      activationId: activation.id,
      active: isActive(activation),
      directional: activation.directional,
      sourceLabel: activation.source === 'mini_assessment' ? 'From a quick check' : 'Base assessment',
    }
  })

  return rows.sort((a, b) => facetDisplayLabel(a.facetId).localeCompare(facetDisplayLabel(b.facetId)))
}

export default function ManagePracticePage() {
  const router = useRouter()
  // The person's own trait words, from the report saved in this browser.
  const [words, setWords] = useState<Map<string, string>>(new Map())
  useEffect(() => { setWords(readReportTraits().words) }, [])
  const [isLoading, setIsLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const [data, setData] = useState<PracticeData | null>(null)
  const [togglingFacet, setTogglingFacet] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  // From the report (NEXT_PUBLIC_REPORT_PAID_V2): ?pick=a,b,c shows those
  // traits as suggestions. Nothing is switched on until "Start these".
  const [pending, setPending] = useState<string[]>([])
  const [pickSource, setPickSource] = useState<PickSource>('strongest')
  const [confirming, setConfirming] = useState(false)
  useEffect(() => {
    if (!REPORT_PAID_V2) return
    const search = new URLSearchParams(window.location.search)
    const raw = search.get('pick')
    if (raw) setPending(raw.split(',').map((x) => x.trim()).filter(Boolean).slice(0, ACTIVE_FACET_CAP))
    setPickSource(search.get('from') === 'added' ? 'added' : 'strongest')
  }, [])

  // Returns whether the refresh succeeded — a toggle can succeed in the
  // database while this refetch fails on a transient network error; without
  // checking this, the switch would silently stay showing its pre-toggle
  // position with no indication the click actually worked. See Practice
  // home's identical comment for the same reasoning.
  async function load(supabase: ReturnType<typeof createClient>, uid: string): Promise<boolean> {
    try {
      setData(await fetchPracticeData(supabase, uid))
      setIsLoading(false)
      return true
    } catch (err) {
      console.error('[Manage] load error:', err)
      setIsLoading(false)
      return false
    }
  }

  useEffect(() => {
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

  async function handleToggle(row: ManageRow) {
    if (!userId) return
    setTogglingFacet(row.facetId)
    setMessage(null)

    const supabase = createClient()

    if (row.active && row.activationId) {
      const result = await deactivateFacet(supabase, row.activationId, userId)
      if (!result.ok) {
        console.error('[Manage] deactivate error:', result.message)
        setMessage('Something went wrong. Try again in a moment.')
      } else {
        const refreshed = await load(supabase, userId)
        if (!refreshed) setMessage('Turned off, but the page could not refresh. Reload to see it.')
      }
    } else {
      const result = await activateFacet(supabase, userId, row.facetId, 'base_assessment')
      if (result.ok) {
        const refreshed = await load(supabase, userId)
        if (!refreshed) setMessage('Turned on, but the page could not refresh. Reload to see it.')
      } else if (result.reason === 'cap') {
        setMessage("You're at your check-in limit. Turn one off first to make room for this one.")
      } else {
        console.error('[Manage] activate error:', result.message)
        setMessage('Something went wrong. Try again in a moment.')
      }
    }

    setTogglingFacet(null)
  }

  async function confirmPending(rows: ManageRow[]) {
    if (!userId) return
    setConfirming(true); setMessage(null)
    const supabase = createClient()
    const toStart = pending.filter((f) => rows.some((r) => r.facetId === f && !r.active))
    let started = 0
    let stopped = false
    for (const f of toStart) {
      const result = await activateFacet(supabase, userId, f, 'base_assessment')
      if (result.ok) { started++; continue }
      stopped = true
      if (result.reason === 'cap') {
        // Name what is already on, so it's clear what to turn off.
        const fresh = await fetchPracticeData(supabase, userId).catch(() => null)
        const on = fresh ? activeActivations(fresh).map((a) => practiceName(a.facet_id, words)) : []
        const left = toStart.slice(started).map((x) => practiceName(x, words))
        setMessage(`You can follow ${ACTIVE_FACET_CAP} traits at a time${on.length ? `, and you already follow ${listWords(on)}` : ''}. Turn one off below to add ${listWords(left)}.`)
      } else {
        setMessage('Something went wrong. Try again in a moment.')
      }
      break
    }
    setPending([]); writePicks([])
    // All started: the next step is the practice itself, not this list.
    if (!stopped && PRACTICE_DAILY) { router.push('/practice?notice=started'); return }
    await load(supabase, userId)
    setConfirming(false)
  }

  if (isLoading || !data) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <p className="font-sans text-meta text-muted">Loading…</p>
      </div>
    )
  }

  const rows = buildManageRows(data)
  const pendingRows = pending.filter((f) => rows.some((r) => r.facetId === f && !r.active))

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center" style={{ position: 'relative' }}>
      {/* Centers the whole screen in the same max-w-md column every other
          practice screen uses — see the check-in page's identical comment
          for why. No-op below 448px. */}
      <div className="w-full max-w-md flex flex-col" style={{ minHeight: '100vh' }}>
      <div style={{ padding: '48px 28px 0 28px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        {/* A way back at the top, as on the check-in screen: with every
            revealed trait listed, Done is far below the fold. */}
        <Link href="/practice" className="font-sans text-meta text-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 44, marginBottom: 6 }}>
          ← Your practice
        </Link>
        <p className="font-sans text-meta text-muted">
          Manage your practice
        </p>
        <h1 className="font-display font-normal text-display-2 text-charcoal">
          What&apos;s part of your check-ins?
        </h1>
        <p className="font-sans text-body text-charcoal-soft" style={{ paddingTop: 2 }}>
          We suggest a few, for focus. You decide what stays.
        </p>
      </div>

      {message && (
        <p
          className="font-sans"
          style={{ ...type.meta, margin: '16px 28px 0 28px', color: '#8a5a3d', padding: '10px 14px', borderRadius: 10, background: '#FBEEE8' }}
        >
          {message}
        </p>
      )}

      {pendingRows.length > 0 && (
        <div style={{ margin: '16px 28px 0 28px', padding: '14px 16px', borderRadius: 12, background: '#FFFFFF', border: '1px solid #E5E1D5' }}>
          <p style={{ ...type.ui, margin: '0 0 4px' }}>Suggested from your report</p>
          <p className="font-sans text-charcoal-soft" style={{ ...type.meta, margin: '0 0 10px' }}>
            {pickSource === 'added'
              ? `The traits you added from your report: ${listWords(pendingRows.map((f) => practiceName(f, words)))}.`
              : `Your ${pendingRows.length === 1 ? 'most pronounced trait' : `${pendingRows.length} most pronounced traits`} from your report: ${listWords(pendingRows.map((f) => practiceName(f, words)))}.`}
            {' '}Nothing is switched on until you start them.
          </p>
          <button type="button" disabled={confirming} onClick={() => confirmPending(rows)} className="font-sans font-medium"
            style={{ ...type.ui, minHeight: 44, padding: '0 16px', borderRadius: 10, border: 0, background: '#262420', color: '#F7F4ED', cursor: 'pointer' }}>
            {confirming ? 'Starting…' : 'Start these'}
          </button>
        </div>
      )}

      <div style={{ padding: '22px 28px 0 28px', flexGrow: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {rows.length === 0 ? (
          <p className="font-sans text-body text-muted">
            Nothing to manage yet. Patterns will show up here once your report reveals them.
          </p>
        ) : (
          rows.map((row) => {
            const isToggling = togglingFacet === row.facetId
            return (
              <ManageRow
                key={row.facetId}
                label={practiceName(row.facetId, words)}
                // Where a trait came from only when it isn't the main
                // assessment (it was on every row, saying nothing).
                sourceLabel={[words.has(row.facetId) ? traitEndsLine(row.facetId) : null, row.directional ? row.sourceLabel : null].filter(Boolean).join(' · ')}
                directional={row.directional}
                active={row.active}
                busy={isToggling}
                onToggle={() => handleToggle(row)}
              />
            )
          })
        )}
      </div>

      {/* Pinned to the bottom, so the way on is always in view. */}
      <div style={{ position: 'sticky', bottom: 0, padding: '16px 28px 28px 28px', background: 'linear-gradient(to top, #F7F4ED 75%, rgba(247,244,237,0))' }}>
        <Link
          href="/practice"
          className="font-sans font-medium"
          style={{ ...type.ui, display: 'block', textAlign: 'center', padding: 15, borderRadius: 10, background: '#262420', color: '#F7F4ED' }}
        >
          Done
        </Link>
      </div>
      </div>
    </div>
  )
}
