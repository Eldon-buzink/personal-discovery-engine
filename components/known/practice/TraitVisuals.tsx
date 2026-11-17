'use client'

// The report's blobs, small, for the practice (NEXT_PUBLIC_PRACTICE_DAILY):
// a trait's blob beside its name, the week grid, and the closing card with
// every trait a person follows. Blobs drift on the shared clock
// (BlobCluster) and hold still under reduced motion.

import Link from 'next/link'
import { addDays, format } from 'date-fns'
import { BlobCluster } from '@/components/known/report/BlobCluster'
import { CLUSTER_COLOURS } from '@/lib/known/blobColour'
import { domainOf } from '@/lib/known/traitOrder'
import { getCheckInPrompt, checkInOptionWord } from '@/lib/known/checkInOptions'
import { type } from '@/lib/design/type'
import { practiceName } from '@/lib/known/practiceLabel'

export const traitColour = (facet: string) => CLUSTER_COLOURS[domainOf(facet) ?? 'Neuroticism']

/**
 * A trait's blob without its word, `size` px across. The cluster draws a
 * single blob at about 37% of its canvas width, so a canvas 2.7x the size,
 * cropped around its centre, gives a blob that fills the box.
 */
export function SmallBlob({ facet, size = 36, colour }: { facet: string; size?: number; colour?: [number, number, number] }) {
  const canvas = size * 2.7
  const scale = canvas / 500
  return (
    <span aria-hidden="true" style={{ display: 'inline-block', position: 'relative', width: size, height: size, flexShrink: 0, pointerEvents: 'none' }}>
      <span style={{ position: 'absolute', width: canvas, left: size / 2 - 250 * scale, top: size / 2 - 160 * scale }}>
        <BlobCluster traits={[{ facet, word: '', strength: 2 }]} hueOf={() => colour ?? traitColour(facet)} onSelect={() => {}} />
      </span>
    </span>
  )
}

/** A trait name with its small blob to the left. */
export function TraitHeading({ facet, name, as: Tag = 'h2', size = 26 }: { facet: string; name: string; as?: 'h2' | 'h3' | 'p'; size?: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <SmallBlob facet={facet} size={Math.round(size * 1.4)} />
      <Tag className="font-trait italic font-semibold text-charcoal" style={{ fontSize: size, lineHeight: 1.2, margin: 0 }}>{name}</Tag>
    </div>
  )
}

/** One trait's week: its answers as rows (high end on top), days as columns, a dot where you answered. */
export function WeekGrid({ facetId, week, weekStart }: { facetId: string; week: { check_in_date: string; response_option: string }[]; weekStart: Date }) {
  const options = [...getCheckInPrompt(facetId).options].reverse()
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const byDay = new Map(week.map((c) => [c.check_in_date, c.response_option]))
  return (
    <div role="table" aria-label="Your answers that week" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) repeat(7, 26px)', rowGap: 6, columnGap: 4, alignItems: 'center' }}>
      {options.map((o) => (
        <div key={o.id} role="row" style={{ display: 'contents' }}>
          <span role="rowheader" className="font-sans text-meta text-muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{checkInOptionWord(facetId, o.id)}</span>
          {days.map((d) => {
            const on = byDay.get(format(d, 'yyyy-MM-dd')) === o.id
            return (
              <span key={d.toISOString()} role="cell" aria-label={on ? `${format(d, 'EEEE')}: ${checkInOptionWord(facetId, o.id)}` : undefined} style={{ display: 'flex', justifyContent: 'center' }}>
                <span style={{ width: on ? 12 : 4, height: on ? 12 : 4, borderRadius: '50%', background: on ? '#262420' : '#DAD3C3' }} />
              </span>
            )
          })}
        </div>
      ))}
      <span />
      {days.map((d) => <span key={d.toISOString()} className="font-sans" style={{ fontSize: 11, color: '#8C8A83', textAlign: 'center' }}>{format(d, 'EEEEE')}</span>)}
    </div>
  )
}

/** The close of a review: every trait followed, as blobs, and the way to change them. */
export function YourTraitsCard({ traits, words }: { traits: { facetId: string }[]; words: Map<string, string> }) {
  // The report's word, or the trait's two ends in plain words; never the science name.
  const name = (f: string) => practiceName(f, words)
  return (
    <section aria-label="Your traits" style={{ marginTop: 36, padding: '18px 18px 20px', borderRadius: 16, background: '#FFFFFF', border: '1px solid #E5E1D5', textAlign: 'center' }}>
      <div aria-hidden="true" style={{ margin: '-6px -18px 0' }}>
        <BlobCluster traits={traits.map((t) => ({ facet: t.facetId, word: name(t.facetId).replace(' or ', ' or\n'), strength: 1 }))} hueOf={(t) => traitColour(t.facet)} onSelect={() => {}} overview labelsInside readability="light" />
      </div>
      <p style={{ ...type.display4, color: '#262420', margin: '4px 0 6px' }}>Still the right traits?</p>
      <p style={{ ...type.body, color: '#56534D', margin: '0 auto 14px', maxWidth: 320 }}>
        These are the ones you check in on. You can swap any of them at any time.
      </p>
      <Link href="/practice/manage" className="font-sans font-medium" style={{ ...type.ui, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 44, padding: '0 18px', borderRadius: 999, border: '1px solid #DAD3C3', color: '#262420' }}>
        Change your traits
      </Link>
      <p style={{ ...type.meta, margin: '14px 0 0' }}>No score. No verdict. Just what you noticed.</p>
    </section>
  )
}
