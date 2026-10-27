'use client'

// Report lab: loads the example person (120 answers, all 30 traits, the
// example trait cards) into this browser's known_session, then opens the
// real /report. Pair with scripts/lab-seed-paid-user.ts on a local Supabase
// to see the report and practice as a signed-in paid user. Lab only.

import { useState } from 'react'
import { type } from '@/lib/design/type'
import { EXAMPLE_BANDS, EXAMPLE_CARDS, exampleResponses } from '@/lib/known/exampleReport'
import { computeFacetScore, getTraitWord } from '@/lib/known/scoring'
import { FACET_QUESTIONS } from '@/lib/known/ring1-questions'

function exampleSession() {
  const answers = exampleResponses()
  const at = new Date().toISOString()
  const ids = Array.from(answers.keys()).sort((a, b) => a - b)
  const lastQuestion = (f: string) => Math.max(...(FACET_QUESTIONS.get(f) ?? []).map((q) => q.id))
  const revealed = Object.keys(EXAMPLE_BANDS).sort((a, b) => lastQuestion(a) - lastQuestion(b))
  return {
    questionOrder: ids,
    responses: ids.map((questionId) => ({ questionId, value: answers.get(questionId)!, answeredAt: at })),
    revealedFacets: revealed,
    patternContents: revealed.map((facet) => ({
      facet,
      traitWord: getTraitWord(facet, computeFacetScore(facet, answers) ?? 3),
      scoreDirection: EXAMPLE_BANDS[facet],
      content: EXAMPLE_CARDS[facet],
    })),
  }
}

export default function LabSeedPage() {
  const [done, setDone] = useState(false)
  const load = () => {
    try {
      localStorage.setItem('known_session', JSON.stringify(exampleSession()))
      localStorage.removeItem('bearing_practice_picks')
      setDone(true)
      window.location.href = '/report'
    } catch { setDone(false) }
  }
  return (
    <main style={{ minHeight: '100vh', background: '#F7F4ED', padding: '64px 16px' }}>
      <div style={{ maxWidth: 520, margin: '0 auto', textAlign: 'center' }}>
        <h1 style={{ ...type.display2, color: '#262420', margin: '0 0 12px' }}>Load the example person</h1>
        <p style={{ ...type.body, color: '#56534D', margin: '0 0 24px' }}>
          Puts the example answers (all 30 traits) in this browser, replacing whatever report is saved here, and opens your report.
        </p>
        <button type="button" onClick={load} style={{ ...type.ui, minHeight: 44, padding: '0 20px', borderRadius: 999, border: 0, background: '#262420', color: '#F7F4ED', cursor: 'pointer' }}>
          {done ? 'Opening your report…' : 'Load and open the report'}
        </button>
      </div>
    </main>
  )
}
