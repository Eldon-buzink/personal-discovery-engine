'use client'

/**
 * /report/lab/single: a separate version of the report for review. Same
 * page structure as the report (intro, the first section, what's next,
 * footer note), on the example report's data (lib/known/exampleReport.ts),
 * with the first section replaced by SingleTraitReport.
 *
 * ?n=5 shows the free state (the first five traits revealed); the default
 * is all 30. Nothing here is saved.
 */

import { useEffect, useMemo, useState } from 'react'
import SiteNav, { NAV_H } from '@/components/known/SiteNav'
import SiteFooter from '@/components/known/SiteFooter'
import { SectionDivider } from '@/components/known/ReportSections'
import { SingleTraitReport } from '@/components/known/report/SingleTraitReport'
import type { ReportTrait } from '@/components/known/report/PaidFirstSection'
import { EXAMPLE_BANDS, EXAMPLE_CARDS, exampleResponses } from '@/lib/known/exampleReport'
import { computeFacetScore, getTraitWord } from '@/lib/known/scoring'
import { FACET_QUESTIONS } from '@/lib/known/ring1-questions'
import { domainOf, traitStrength } from '@/lib/known/traitOrder'
import { CLUSTER_COLOURS } from '@/lib/known/blobColour'
import { evaluateRelationships } from '@/lib/known/relationships'
import { type } from '@/lib/design/type'

const charcoal = '#262420'
const charcoalSoft = '#56534D'
const cream = '#F7F4ED'
const line = '#E5E1D5'

function buildTraits(): { traits: ReportTrait[]; responses: Map<number, number> } {
  const responses = exampleResponses()
  // Reveal order as if answered in question order, as on the example report.
  const lastQuestion = (f: string) => Math.max(...(FACET_QUESTIONS.get(f) ?? []).map((q) => q.id))
  const revealed = Object.keys(EXAMPLE_BANDS).sort((a, b) => lastQuestion(a) - lastQuestion(b))
  const traits = revealed.map((facet, idx) => {
    const score = computeFacetScore(facet, responses) ?? 3
    const cluster = domainOf(facet) ?? 'Neuroticism'
    return { facet, word: getTraitWord(facet, score), cluster, score, strength: traitStrength(score), revealIndex: idx, direction: EXAMPLE_BANDS[facet], colour: CLUSTER_COLOURS[cluster], content: EXAMPLE_CARDS[facet] }
  })
  return { traits, responses }
}

export default function SingleReportLab() {
  const { traits: all, responses } = useMemo(buildTraits, [])
  const [n, setN] = useState<5 | 30>(30)
  const [added, setAdded] = useState<string[]>([])
  useEffect(() => { if (new URLSearchParams(window.location.search).get('n') === '5') setN(5) }, [])
  const setCount = (v: 5 | 30) => {
    setN(v)
    const u = new URL(window.location.href)
    if (v === 5) u.searchParams.set('n', '5'); else u.searchParams.delete('n')
    u.searchParams.delete('trait')
    window.history.replaceState(null, '', u)
  }

  const traits = useMemo(() => all.slice(0, n), [all, n])
  // Every curated tension among the shown traits (not just one per trait).
  const tensions = useMemo(
    () => evaluateRelationships(traits.map((t) => ({ facet: t.facet, traitWord: t.word, direction: t.direction, score: t.score }))).filter((r) => r.kind === 'tension'),
    [traits],
  )

  return (
    <>
      <SiteNav />
      <div style={{ background: cream, minHeight: '100vh', paddingTop: NAV_H }}>
        <div style={{ padding: '0 16px 64px' }}>

          <div style={{ maxWidth: 560, margin: '20px auto 0', padding: '8px 8px 8px 16px', borderRadius: 999, background: '#F3F1EB', border: `1px solid ${line}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <p style={{ ...type.meta, color: charcoalSoft, margin: 0 }}>Lab: example data, nothing saved.</p>
            <div role="group" aria-label="How many traits" style={{ display: 'flex', gap: 4 }}>
              {([5, 30] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={n === v}
                  onClick={() => setCount(v)}
                  style={{ ...type.ui, minHeight: 36, padding: '0 14px', borderRadius: 999, border: 'none', cursor: 'pointer', background: n === v ? charcoal : 'transparent', color: n === v ? cream : charcoalSoft }}
                >
                  {v === 5 ? '5 traits (free)' : '30 traits (paid)'}
                </button>
              ))}
            </div>
          </div>

          {/* ── Intro (as in the report) ── */}
          <div style={{ padding: '36px 0 30px', textAlign: 'center' }}>
            <h1 style={{ ...type.display2, color: charcoal, margin: '0 0 12px' }}>Everything found so far.</h1>
            <p style={{ ...type.body, color: charcoalSoft, maxWidth: 380, margin: '0 auto' }}>Pick a trait to see what it means for you.</p>
          </div>

          <SingleTraitReport
            key={n}
            traits={traits}
            responses={responses}
            tensions={tensions}
            added={added}
            onAdd={(f) => setAdded((a) => (a.includes(f) ? a.filter((x) => x !== f) : [...a, f]))}
          />

          <div style={{ maxWidth: 560, margin: '0 auto' }}>
            <SectionDivider marker="What's next" />
            <p style={{ ...type.body, color: charcoalSoft, textAlign: 'center', margin: 0 }}>The practice and next-step panels stay as they are on the report.</p>
            <div style={{ marginTop: 64, paddingTop: 28, borderTop: `1px solid ${line}`, textAlign: 'center' }}>
              <p style={{ ...type.meta }}>A living report. It grows as you keep exploring.</p>
            </div>
          </div>
        </div>
      </div>
      <SiteFooter />
    </>
  )
}
