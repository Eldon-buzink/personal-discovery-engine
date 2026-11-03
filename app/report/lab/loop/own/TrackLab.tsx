'use client'

// Report lab: Manage with "Track something else". Three groups: the traits
// in your practice, a field where you say what you'd like to track (the
// platform suggests up to 3 of your report's traits, each in its own colour
// with your report word), and the rest of your report behind a link. Adding
// is the same switch as any trait; the shared cap of 4 applies. Nothing is
// stored. All copy is [LAB COPY]. Lab only.

import { useState, type ReactNode } from 'react'
import { type, color } from '@/lib/design/type'
import { CLUSTER_COLOURS } from '@/lib/known/blobColour'
import { domainOf } from '@/lib/known/traitOrder'
import { ACTIVE_FACET_CAP } from '@/lib/known/practiceConfig'
import { facetDisplayLabel } from '@/lib/known/miniAssessmentScoring'
import { SUGGEST_TEXT_MAX, suggestCandidates, type TraitSuggestion } from '@/lib/known/traitSuggest'
import ManageRow from '@/components/known/practice/ManageRow'
import { DayBlobDefs } from '@/components/known/practice/DayBlob'
import { WordBlob } from '@/components/known/practice/WordBlob'
import { useLabFrame } from '../labFrame'
import { ACTIVE, ACTIVE_FULL, labSuggest, reportWord, type TrackViewId } from './trackData'

const ink = color.ink, soft = color.body, line = '#E5E1D5'
const colourOf = (facet: string) => CLUSTER_COLOURS[domainOf(facet) ?? 'Neuroticism']
const EXAMPLE = "I want to track how I'm socialising"

const QuietLink = ({ children, onClick, expanded }: { children: ReactNode; onClick: () => void; expanded?: boolean }) => (
  <button type="button" aria-expanded={expanded} onClick={onClick} style={{ ...type.ui, color: ink, background: 'none', border: 0, padding: 0, minHeight: 44, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer' }}>{children}</button>
)
const H2 = ({ children }: { children: ReactNode }) => <h2 style={{ ...type.display4, color: ink, margin: '36px 0 10px' }}>{children}</h2>

function SuggestionCard({ s, full, added, onAdd }: { s: TraitSuggestion; full: boolean; added: boolean; onAdd: () => void }) {
  return (
    <div style={{ display: 'flex', gap: 14, alignItems: 'center', padding: '12px 14px 12px 8px', borderRadius: 16, border: `1px solid ${line}`, background: '#FFFFFF' }}>
      <WordBlob seed={`track-${s.facetId}`} colour={colourOf(s.facetId)} word={reportWord(s.facetId)} size={88} animate settle={added} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ ...type.meta, margin: 0 }}>{facetDisplayLabel(s.facetId)}</p>
        {s.reason && <p style={{ ...type.body, color: ink, margin: '2px 0 0' }}>{s.reason}</p>}
      </div>
      {added
        ? <span style={{ ...type.ui, color: soft }}>Added</span>
        : <button type="button" disabled={full} onClick={onAdd} style={{ ...type.ui, minHeight: 40, padding: '0 16px', borderRadius: 999, border: `1px solid ${full ? '#DAD3C3' : ink}`, background: full ? 'transparent' : ink, color: full ? '#B9B5AB' : color.bg, cursor: full ? 'default' : 'pointer', flexShrink: 0 }}>Add</button>}
    </div>
  )
}

function Manage({ start, full, moreOpen }: { start: string; full: boolean; moreOpen: boolean }) {
  const [active, setActive] = useState<string[]>(full ? ACTIVE_FULL : ACTIVE)
  const [text, setText] = useState(start)
  const [asked, setAsked] = useState<string | null>(start || null)
  const [open, setOpen] = useState(moreOpen)
  const atCap = active.length >= ACTIVE_FACET_CAP
  const suggestions = asked ? labSuggest(asked, full ? ACTIVE_FULL : ACTIVE) : []
  const rest = suggestCandidates().map((c) => c.facetId).filter((f) => !active.includes(f))
  return (
    <main style={{ minHeight: '100vh', background: color.bg, padding: '20px 16px 64px' }}>
      <DayBlobDefs />
      <div style={{ maxWidth: 560, margin: '0 auto' }}>
        <p style={{ ...type.meta, margin: '0 0 16px', color: '#B4532A' }}>[LAB COPY] Suggestions here come from a keyword stand-in; the real ones come from the model.</p>
        <h1 style={{ ...type.display2, color: ink, margin: 0 }}>Your practice</h1>
        <p style={{ ...type.meta, margin: '4px 0 0' }}>{active.length} of {ACTIVE_FACET_CAP} traits</p>

        <div style={{ display: 'grid', gap: 8, marginTop: 20 }}>
          {active.map((f) => <ManageRow key={f} label={reportWord(f)} sourceLabel={facetDisplayLabel(f)} directional={false} active onToggle={() => setActive(active.filter((x) => x !== f))} />)}
        </div>

        <H2>Track something else</H2>
        <label htmlFor="track" style={{ ...type.body, color: soft, display: 'block' }}>Say what you&apos;d like to keep an eye on, and we&apos;ll find the traits in your report that fit.</label>
        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          <input id="track" value={text} maxLength={SUGGEST_TEXT_MAX} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && text.trim()) setAsked(text) }} placeholder={EXAMPLE}
            style={{ ...type.body, flex: 1, minWidth: 0, padding: '12px 14px', borderRadius: 12, border: '1px solid #DAD3C3', background: '#FFFFFF', color: ink }} />
          <button type="button" disabled={!text.trim()} onClick={() => setAsked(text)} style={{ ...type.ui, padding: '0 18px', borderRadius: 12, border: 0, background: ink, color: color.bg, opacity: text.trim() ? 1 : 0.5, cursor: text.trim() ? 'pointer' : 'default' }}>Suggest</button>
        </div>
        <p style={{ ...type.meta, margin: '6px 0 0' }}>What you write is used once to find a match and isn&apos;t saved.</p>

        {asked && (
          <div aria-live="polite" style={{ marginTop: 16 }}>
            {suggestions.length > 0 ? (
              <div style={{ display: 'grid', gap: 8 }}>
                {suggestions.map((s) => <SuggestionCard key={s.facetId} s={s} full={atCap && !active.includes(s.facetId)} added={active.includes(s.facetId)} onAdd={() => setActive([...active, s.facetId])} />)}
                {atCap && suggestions.some((s) => !active.includes(s.facetId)) && <p style={{ ...type.meta, margin: '2px 0 0' }}>You&apos;re tracking {ACTIVE_FACET_CAP}. Turn one off above to add another.</p>}
              </div>
            ) : (
              <p style={{ ...type.body, color: soft, margin: 0 }}>Nothing in your report fits that closely. Try saying it another way, or look through the rest of your report below.</p>
            )}
          </div>
        )}

        <H2>More from your report</H2>
        <QuietLink expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide' : `See all ${rest.length}`}</QuietLink>
        {open && (
          <div style={{ display: 'grid', gap: 8, marginTop: 4 }}>
            {rest.map((f) => <ManageRow key={f} label={reportWord(f)} sourceLabel={facetDisplayLabel(f)} directional={false} active={false} onToggle={() => !atCap && setActive([...active, f])} />)}
          </div>
        )}
      </div>
    </main>
  )
}

export default function TrackLab({ s, t, id }: { s: TrackViewId; t: number | null; id: string | null }) {
  useLabFrame(t, id)
  switch (s) {
    case 'manage': return <Manage start="" full={false} moreOpen={false} />
    case 'manage-suggested': return <Manage start={EXAMPLE} full={false} moreOpen={false} />
    case 'manage-full': return <Manage start={EXAMPLE} full moreOpen={false} />
    case 'manage-nomatch': return <Manage start="I want to track my sleep schedule on trips" full={false} moreOpen={false} />
    case 'manage-more': return <Manage start="" full={false} moreOpen />
  }
}
