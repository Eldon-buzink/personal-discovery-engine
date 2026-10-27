'use client'

// Report lab: the practice that comes with the paid example person. Three
// screens, built from the real practice components and functions:
//   1. Manage, opened from the report with the picks (or the four strongest
//      traits) suggested; nothing is on until "Start these".
//   2. The practice home after starting them: no check-ins yet.
//   3. The first check-in for the first of them.
// Names come from practiceName() with this person's trait words, as on the
// real pages. No account, no database: started traits live in this page.

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { type } from '@/lib/design/type'
import { FACET_DESCRIPTIONS } from '@/lib/known/scoring'
import { facetDisplayLabel } from '@/lib/known/miniAssessmentScoring'
import { practiceName, traitEndsLine } from '@/lib/known/practiceLabel'
import { computeStage, formatStageCompact } from '@/lib/known/practiceStage'
import { practicePurposeCopy } from '@/lib/known/practicePurpose'
import { getCheckInPrompt } from '@/lib/known/checkInOptions'
import { ACTIVE_FACET_CAP } from '@/lib/known/practiceConfig'
import { directionalAccent } from '@/lib/known/practiceTokens'
import { mostPronounced } from '@/components/known/report/PaidFirstSection'
import PracticeHomeCard from '@/components/known/practice/PracticeHomeCard'
import ManageRow from '@/components/known/practice/ManageRow'
import CheckInAnswerRows from '@/components/known/practice/CheckInAnswerRows'
import { useExamplePerson } from '../PaidUserReport'

const css = `
  .pu-grid{display:flex;justify-content:center;align-items:flex-start;gap:28px;padding:0 16px 80px;}
  .pu-step{width:400px;max-width:100%;flex:0 0 auto;}
  .pu-screen{border:1px solid rgba(38,36,32,0.14);border-radius:24px;overflow:hidden;background:#F7F4ED;}
  @media(max-width:1300px){.pu-grid{flex-direction:column;align-items:center;}}
`

export default function PaidUserPractice() {
  const { traits, words } = useExamplePerson()
  const strongest = useMemo(() => mostPronounced(traits).map((t) => t.facet), [traits])
  const [suggested, setSuggested] = useState<string[]>([])
  const [active, setActive] = useState<string[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)

  // Same rule as the report's practice link: the picks, else the four strongest.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get('pick')
    const picks = p ? p.split(',').filter((f) => words.has(f)) : []
    setSuggested((picks.length ? picks : strongest).slice(0, ACTIVE_FACET_CAP))
  }, [strongest, words])

  const rows = useMemo(() => Array.from(words.keys()).sort((a, b) => facetDisplayLabel(a).localeCompare(facetDisplayLabel(b))), [words])
  const pending = suggested.filter((f) => !active.includes(f))
  const start = () => {
    const room = ACTIVE_FACET_CAP - active.length
    setActive([...active, ...pending.slice(0, room)])
    setMessage(pending.length > room ? `You can follow ${ACTIVE_FACET_CAP} traits at a time. Turn one off to make room for the rest.` : null)
  }
  const toggle = (f: string) => {
    if (active.includes(f)) { setActive(active.filter((x) => x !== f)); return }
    if (active.length >= ACTIVE_FACET_CAP) { setMessage("You're at your check-in limit. Turn one off first to make room for this one."); return }
    setMessage(null); setActive([...active, f])
  }

  const homeTraits = active.length ? active : suggested
  const first = homeTraits[0]
  const prompt = first ? getCheckInPrompt(first) : null
  const stageLine = formatStageCompact(computeStage(0, 0))

  return (
    <div className="bg-cream" style={{ minHeight: '100vh' }}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '32px 16px 28px', textAlign: 'center' }}>
        <p style={{ ...type.meta, margin: '0 0 8px' }}>Report lab · <Link href="/report/lab/paid-user" style={{ color: '#262420' }}>back to the report</Link></p>
        <h1 style={{ ...type.display2, color: '#262420', margin: '0 0 10px' }}>The practice that comes with this report</h1>
        <p style={{ ...type.body, color: '#56534D', margin: 0 }}>
          The same person, day one. The report suggests {suggested.length === ACTIVE_FACET_CAP ? `their ${ACTIVE_FACET_CAP} strongest traits` : 'the traits they added'}; nothing starts until they confirm.
          {active.length === 0 ? ' Screens 2 and 3 show what it looks like once they press "Start these".' : ''}
        </p>
      </div>

      <ol className="pu-grid" style={{ listStyle: 'none', margin: 0 }}>
        {/* 1. Manage */}
        <li className="pu-step">
          <h2 style={{ ...type.display4, color: '#262420', margin: '0 0 10px' }}>1. Manage your practice</h2>
          <div className="pu-screen">
            <div style={{ padding: '40px 24px 0', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <p className="font-sans text-meta text-muted">Manage your practice</p>
              <p className="font-display font-normal text-display-2 text-charcoal">What&apos;s part of your check-ins?</p>
              <p className="font-sans text-body text-charcoal-soft" style={{ paddingTop: 2 }}>We suggest a few, for focus. You decide what stays.</p>
            </div>
            {message && <p className="font-sans" style={{ ...type.meta, margin: '16px 24px 0', color: '#8a5a3d', padding: '10px 14px', borderRadius: 10, background: '#FBEEE8' }}>{message}</p>}
            {pending.length > 0 && (
              <div style={{ margin: '16px 24px 0', padding: '14px 16px', borderRadius: 12, background: '#FFFFFF', border: '1px solid #E5E1D5' }}>
                <p style={{ ...type.ui, margin: '0 0 4px' }}>Suggested from your report</p>
                <p className="font-sans text-charcoal-soft" style={{ ...type.meta, margin: '0 0 10px' }}>{pending.map((f) => practiceName(f, words)).join(', ')}. Nothing is switched on until you start them.</p>
                <button type="button" onClick={start} className="font-sans font-medium" style={{ ...type.ui, minHeight: 44, padding: '0 16px', borderRadius: 10, border: 0, background: '#262420', color: '#F7F4ED', cursor: 'pointer' }}>Start these</button>
              </div>
            )}
            <div style={{ padding: '16px 24px 28px', display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 560, overflowY: 'auto' }}>
              {rows.map((f) => (
                <ManageRow key={f} label={practiceName(f, words)} sourceLabel={`${traitEndsLine(f)} · Base assessment`} directional={false} active={active.includes(f)} onToggle={() => toggle(f)} />
              ))}
            </div>
          </div>
        </li>

        {/* 2. Practice home */}
        <li className="pu-step">
          <h2 style={{ ...type.display4, color: '#262420', margin: '0 0 10px' }}>2. Practice home</h2>
          <div className="pu-screen" style={{ padding: '40px 24px 28px', opacity: active.length ? 1 : 0.6 }}>
            <p className="font-sans text-meta text-muted" style={{ marginBottom: 4 }}>Your practice</p>
            <p className="font-display font-normal text-display-2 text-charcoal">What you&apos;re noticing</p>
            <p className="font-sans text-body text-charcoal-soft" style={{ marginTop: 10 }}>Your practice is where you work with what your report found. Pick up to four traits, check in on them for a moment each day, and see how they move over the weeks.</p>
            <p className="font-sans text-meta text-muted" style={{ marginTop: 8, marginBottom: 24 }}>Pick a trait · Check in daily · Weekly read, 4-week report, quarterly review</p>
            <div className="flex items-baseline justify-between" style={{ marginBottom: 10 }}>
              <p className="font-sans text-meta text-muted">Active</p>
              <span className="font-sans text-ui text-muted" style={{ textDecoration: 'underline' }}>Edit</span>
            </div>
            <div className="flex flex-col gap-3">
              {homeTraits.map((f) => (
                <PracticeHomeCard key={f} facetId={f} label={practiceName(f, words)} showBadge={false} bodyCopy={FACET_DESCRIPTIONS[f] ?? ''} stageLine={stageLine} checkedInToday={false} weeklyQualifies={false} weeklyProgress={null} />
              ))}
            </div>
            <p className="font-sans text-meta text-muted" style={{ margin: '28px 0 10px' }}>Your reviews</p>
            <div className="flex flex-col gap-2">
              {homeTraits.map((f) => (
                <div key={f} style={{ padding: '14px 16px', borderRadius: 12, border: '1px solid #DAD3C3', background: '#FFFFFF' }}>
                  <div className="font-sans font-medium text-ui text-charcoal">{practiceName(f, words)}</div>
                  <div className="font-sans text-meta text-muted" style={{ marginTop: 2 }}>Weekly read and 4-week report</div>
                </div>
              ))}
            </div>
          </div>
        </li>

        {/* 3. First check-in */}
        <li className="pu-step">
          <h2 style={{ ...type.display4, color: '#262420', margin: '0 0 10px' }}>3. First check-in</h2>
          {first && prompt && (
            <div className="pu-screen" style={{ padding: '40px 24px 28px', display: 'flex', flexDirection: 'column', gap: 24, opacity: active.length ? 1 : 0.6 }}>
              <span className="font-sans text-meta text-muted">← Your practice</span>
              <div className="flex items-center gap-2">
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: directionalAccent }} />
                <p className="font-sans text-meta text-muted">Today&apos;s check-in</p>
              </div>
              <div>
                <p className="font-display font-normal text-display-2 text-charcoal" style={{ marginBottom: 12 }}>{facetDisplayLabel(first)}</p>
                <p className="font-sans text-body text-charcoal-soft">{prompt.question}</p>
                <p className="font-sans text-meta text-muted" style={{ marginTop: 10 }}>{practicePurposeCopy(false)}</p>
              </div>
              <CheckInAnswerRows options={prompt.options} selected={selected} onSelect={setSelected} />
            </div>
          )}
        </li>
      </ol>
    </div>
  )
}
