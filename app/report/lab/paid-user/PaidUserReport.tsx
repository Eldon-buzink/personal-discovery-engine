'use client'

// Report lab: the report as a paid user sees it with all 30 Ring 1 traits
// found and no branch done yet. The example person's 120 answers
// (lib/known/exampleReport.ts), the paid first section, and "What's next"
// with the same functions the report uses (NEXT_PUBLIC_REPORT_CTA): the
// branches come from the suggestion engine and nextBranchOrder(), so only
// what the logic offers this person is shown. Buttons don't leave the lab;
// they say where the real report would go. "Go to your practice" opens the
// practice that comes with this person.

import { useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import SiteNav, { NAV_H } from '@/components/known/SiteNav'
import SiteFooter from '@/components/known/SiteFooter'
import { type } from '@/lib/design/type'
import { EXAMPLE_BANDS, EXAMPLE_CARDS, exampleResponses } from '@/lib/known/exampleReport'
import { computeFacetScore, getTraitWord } from '@/lib/known/scoring'
import { FACET_QUESTIONS } from '@/lib/known/ring1-questions'
import { domainOf, traitStrength } from '@/lib/known/traitOrder'
import { CLUSTER_COLOURS } from '@/lib/known/blobColour'
import { winningRelationships } from '@/lib/known/relationships'
import { suggestNextBranch, suggestQualifyingBranches, type Branch } from '@/lib/known/branchSuggestion'
import { nextBranchOrder, reportCta, type CtaAction } from '@/lib/known/reportCta'
import { ctaCopy } from '@/lib/known/reportCtaCopy'
import { manageHref } from '@/lib/known/practicePicks'
import { PaidFirstSection, mostPronounced, type ReportTrait } from '@/components/known/report/PaidFirstSection'
import { ReportCtaBar, ReportCtaPanel, useCtaBarHidden } from '@/components/known/report/ReportCta'
import { BRANCH_EXPLORE_LABELS, BRANCH_ROUTES, PracticeCard, SectionDivider } from '@/components/known/ReportSections'

const charcoal = '#262420'
const charcoalSoft = '#56534D'
const cream = '#F7F4ED'
const line = '#E5E1D5'

const reportCSS = `
  .report-cards-row{display:flex;gap:12px;}
  @media(max-width:560px){ .report-cards-row{flex-direction:column;} }
`

export function useExamplePerson() {
  return useMemo(() => {
    const responses = exampleResponses()
    const lastQuestion = (f: string) => Math.max(...(FACET_QUESTIONS.get(f) ?? []).map((q) => q.id))
    const revealed = Object.keys(EXAMPLE_BANDS).sort((a, b) => lastQuestion(a) - lastQuestion(b))
    const facets = revealed.map((facet, idx) => {
      const score = computeFacetScore(facet, responses) ?? 3
      return { facet, traitWord: getTraitWord(facet, score), hueOffset: idx, score }
    })
    const traits: ReportTrait[] = facets.map((f) => {
      const cluster = domainOf(f.facet) ?? 'Neuroticism'
      return { facet: f.facet, word: f.traitWord, cluster, score: f.score, strength: traitStrength(f.score), revealIndex: f.hueOffset, direction: EXAMPLE_BANDS[f.facet], colour: CLUSTER_COLOURS[cluster], content: EXAMPLE_CARDS[f.facet] }
    })
    const relationships = Array.from(new Map(Array.from(winningRelationships(facets.map((f) => ({ facet: f.facet, traitWord: f.traitWord, direction: EXAMPLE_BANDS[f.facet], score: f.score })), 5).values()).map((r) => [r.id, r])).values())
    const words = new Map(facets.map((f) => [f.facet, f.traitWord]))
    return { responses, traits, relationships, words, facets }
  }, [])
}

export default function PaidUserReport() {
  const { responses, traits, relationships, facets } = useExamplePerson()
  const [picks, setPicks] = useState<string[]>([])
  const [clicked, setClicked] = useState<string | null>(null)
  const firstRef = useRef<HTMLElement>(null)
  const panelRef = useRef<HTMLElement>(null)

  // What's next, exactly as /report works it out for this person.
  const engineInput = facets.map((f) => ({ facet: f.facet, traitWord: f.traitWord, scoreDirection: EXAMPLE_BANDS[f.facet], branch: 'ring1' as const, content: EXAMPLE_CARDS[f.facet] }))
  const completed: Branch[] = []
  const suggestion = suggestNextBranch(engineInput, completed)
  const qualifying = suggestQualifyingBranches(engineInput, completed)
  const ranked = nextBranchOrder(qualifying.map((b) => b.branch), suggestion?.branch ?? null, completed, Object.keys(BRANCH_ROUTES) as Branch[])
  const cta = reportCta({ isSample: false, isPaid: true, revealed: 30, ring1Complete: true, branchInProgress: null, suggestion: ranked[0] ?? null, otherBranches: ranked.slice(1), exploreLabel: (b) => BRANCH_EXPLORE_LABELS[b] })
  const contributing = qualifying[0]?.contributingFacets ?? suggestion?.contributingFacets ?? []
  const text = ctaCopy(cta, { answered: 120, revealed: 30, suggestionWords: contributing.map((f) => facets.find((x) => x.facet === f)?.traitWord).filter((w): w is string => !!w).slice(0, 2) })
  const practiceHref = manageHref(picks, mostPronounced(traits).map((t) => t.facet)).replace('/practice/manage', '/report/lab/paid-user/practice')
  const barHidden = useCtaBarHidden(firstRef, panelRef, false)

  const onAction = (a: CtaAction) => {
    if (a.kind === 'practice') { window.location.href = practiceHref; return }
    const to = a.kind === 'explore' || (a.kind === 'continue' && a.branch) ? BRANCH_ROUTES[(a as { branch: Branch }).branch] : '/assessment'
    setClicked(`"${a.label}" would open ${to} in the real report.`)
  }

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: reportCSS }} />
      <SiteNav />
      <div style={{ background: cream, minHeight: '100vh', paddingTop: NAV_H }}>
        <div style={{ maxWidth: 560, margin: '0 auto', padding: '0 22px 64px' }}>
          <div style={{ marginTop: 20, padding: '10px 16px', borderRadius: 10, background: '#F3F1EB', border: `1px solid ${line}`, textAlign: 'center' }}>
            <p style={{ ...type.meta, color: charcoalSoft, margin: 0 }}>
              Report lab: a paid user with all 30 traits and no branch done yet. Example answers. <Link href="/report/lab/paid-user/practice" style={{ color: charcoal }}>See their practice</Link>
            </p>
            {clicked && <p role="status" style={{ ...type.meta, color: charcoal, margin: '6px 0 0' }}>{clicked}</p>}
          </div>

          <div style={{ padding: '36px 0 30px', textAlign: 'center' }}>
            <p style={{ ...type.meta, marginBottom: 12 }}>Your report</p>
            <h1 style={{ ...type.display2, color: charcoal, margin: '0 0 12px' }}>Everything found so far.</h1>
            <p style={{ ...type.body, color: charcoalSoft, maxWidth: 380, margin: '0 auto' }}>All patterns surface here as you explore.</p>
          </div>

          <section ref={firstRef} style={{ textAlign: 'center' }}>
            <p style={{ ...type.meta, marginBottom: 6, textAlign: 'center' }}>Who you are</p>
            <PaidFirstSection traits={traits} responses={responses} relationships={relationships} insightFor={() => undefined} renderPending={() => null} onPicksChange={setPicks} />
          </section>

          <SectionDivider marker="What's next" />
          <PracticeCard isAuthenticated href={practiceHref} label="Go to your practice" />
          <ReportCtaPanel cta={cta} copy={text} onAction={onAction} panelRef={panelRef} />

          <div style={{ marginTop: 64, paddingTop: 28, borderTop: `1px solid ${line}`, textAlign: 'center' }}>
            <p style={{ ...type.meta }}>A living report. It grows as you keep exploring.</p>
          </div>
        </div>
      </div>
      <SiteFooter />
      <ReportCtaBar cta={cta} copy={text} onAction={onAction} hidden={barHidden} />
    </>
  )
}
