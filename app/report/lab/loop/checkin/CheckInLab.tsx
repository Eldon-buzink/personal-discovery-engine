'use client'

// Report lab: the daily check-in, current and stacked option A, for the demo
// person (Activity Level, 1 of 3). The current one is the real page's layout
// with the real answer rows (CheckInAnswerRows); stacked A changes only the
// answer rows: a soft blob, the answer word in italic serif and its
// sentence. The chosen blob fills and settles; the others stay faint.
// ?pick=low|mid|high starts with an answer chosen; ?t=<ms> pauses the motion
// (useLabFrame). Nothing is stored. Lab only.

import { useState } from 'react'
import { type, color } from '@/lib/design/type'
import { CLUSTER_COLOURS, type HSL } from '@/lib/known/blobColour'
import { domainOf } from '@/lib/known/traitOrder'
import { checkInOptionWord, getCheckInPrompt, type CheckInOption, type CheckInOptionId } from '@/lib/known/checkInOptions'
import { practicePurposeCopy } from '@/lib/known/practicePurpose'
import CheckInAnswerRows from '@/components/known/practice/CheckInAnswerRows'
import TraitLibraryLink from '@/components/known/practice/TraitLibraryLink'
import { BlobCluster } from '@/components/known/report/BlobCluster'
import { DayBlob, DayBlobDefs } from '@/components/known/practice/DayBlob'
import { useLabFrame } from '../labFrame'
import { ACTIVITY } from '../scenario'

const ink = color.ink, soft = color.body

/** Stacked option A: one row per answer, low to high. */
function StackedRows({ facet, colour, options, selected, onSelect }: { facet: string; colour: HSL; options: CheckInOption[]; selected: string | null; onSelect: (id: CheckInOptionId) => void }) {
  return (
    <div role="group" aria-label={getCheckInPrompt(facet).question} style={{ display: 'grid', gap: 8 }}>
      {options.map((o) => {
        const on = selected === o.id
        const word = checkInOptionWord(facet, o.id)
        const sentence = o.label.slice(o.label.indexOf('.') + 1).trim()
        return (
          <button key={o.id} type="button" aria-pressed={on} onClick={() => onSelect(o.id)} className="day-ui-fade"
            style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', textAlign: 'left', padding: '10px 16px 10px 8px', minHeight: 68, borderRadius: 16, border: `1.5px solid ${on ? ink : '#E5E1D5'}`, background: on ? '#FFFFFF' : 'transparent', cursor: 'pointer' }}>
            <DayBlob key={`${o.id}-${on}`} seed={`checkin-${facet}-${o.id}`} colour={colour} size={48} state={on ? 'filled' : 'faint'} animate={on} settle={on} />
            <span>
              <span style={{ ...type.traitWord, fontSize: 22, color: ink, display: 'block' }}>{word}</span>
              <span style={{ ...type.body, color: soft }}>{sentence}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

export default function CheckInLab({ v, pick, t, id }: { v: 'current' | 'stacked'; pick: CheckInOptionId | null; t: number | null; id: string | null }) {
  useLabFrame(t, id)
  const [selected, setSelected] = useState<CheckInOptionId | null>(pick)
  const facet = ACTIVITY.facet, name = ACTIVITY.name
  const colour = CLUSTER_COLOURS[domainOf(facet) ?? 'Neuroticism']
  const prompt = getCheckInPrompt(facet)
  return (
    <main className="min-h-screen bg-cream flex flex-col items-center">
      <DayBlobDefs />
      <div className="w-full max-w-md flex flex-col" style={{ padding: '40px 28px 40px 28px' }}>
        <p style={{ ...type.meta, margin: 0, color: '#B4532A' }}>[LAB COPY] {v === 'current' ? 'The current check-in (lab copy of the real layout).' : 'Stacked option A: only the answer rows change.'}</p>
        <span className="font-sans text-meta text-muted" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>← Your practice</span>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '10px 0 22px' }}>
          <p className="font-sans text-meta text-muted" style={{ margin: 0 }}>Today&apos;s check-in · 1 of 3</p>
          <div aria-hidden="true" style={{ display: 'flex', gap: 6 }}>
            {[0, 1, 2].map((n) => <span key={n} style={{ width: 8, height: 8, borderRadius: '50%', background: n === 0 ? '#262420' : '#DAD3C3' }} />)}
          </div>
        </div>
        <h1 className="sr-only">{name}</h1>
        <div aria-hidden="true" style={{ margin: '-36px -28px -52px' }}>
          <BlobCluster traits={[{ facet, word: name, strength: 2 }]} hueOf={() => colour} onSelect={() => {}} labelsInside readability="light" />
        </div>
        <div style={{ textAlign: 'center' }}><TraitLibraryLink facet={facet} /></div>
        <p className="font-sans text-body text-charcoal-soft" style={{ margin: '14px 0 4px' }}>{prompt.question}</p>
        <p className="font-sans text-meta text-muted" style={{ margin: '0 0 16px' }}>{practicePurposeCopy(false)}</p>
        {v === 'current'
          ? <CheckInAnswerRows options={prompt.options} selected={selected} onSelect={setSelected} />
          : <StackedRows facet={facet} colour={colour} options={prompt.options} selected={selected} onSelect={setSelected} />}
        <button type="button" className="font-sans text-ui text-muted" style={{ marginTop: 6, minHeight: 44, background: 'none', border: 0, padding: 0, textDecoration: 'underline', cursor: 'pointer', alignSelf: 'flex-start' }}>Add a note</button>
        <button type="button" disabled={!selected} className="font-sans font-medium"
          style={{ ...type.ui, marginTop: 20, padding: 15, borderRadius: 10, border: 0, background: '#262420', color: '#F7F4ED', opacity: selected ? 1 : 0.5, cursor: selected ? 'pointer' : 'default' }}>Next</button>
        <button type="button" className="font-sans text-meta text-muted" style={{ minHeight: 44, marginTop: 4, background: 'none', border: 0, cursor: 'pointer' }}>Skip this one</button>
      </div>
    </main>
  )
}
