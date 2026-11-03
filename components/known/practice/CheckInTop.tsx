'use client'

// The top of the daily check-in, shared by the real page
// (app/(app)/practice/checkin) and the lab copy: one quiet row (back on the
// left, the step on the right), the trait's blob, then the question as the
// heading and the purpose line, centred under the blob.

import Link from 'next/link'
import { type } from '@/lib/design/type'
import { BlobCluster } from '@/components/known/report/BlobCluster'
import TraitLibraryLink from '@/components/known/practice/TraitLibraryLink'
import type { HSL } from '@/lib/known/blobColour'

const rowText = { ...type.meta, display: 'inline-flex', alignItems: 'center', minHeight: 44 } as const

export default function CheckInTop({ back, step, total, facet, name, colour, question, purpose }: {
  /** Step 1 links back to the practice; later steps go back one step. */
  back: { href: string } | { onClick: () => void }
  step: number
  total: number
  facet: string
  name: string
  colour: HSL
  question: string
  purpose: string
}) {
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {'href' in back
          ? <Link href={back.href} style={rowText}>← Your practice</Link>
          : <button type="button" onClick={back.onClick} style={{ ...rowText, background: 'none', border: 0, padding: 0, cursor: 'pointer' }}>← Back</button>}
        <p style={{ ...type.meta, margin: 0 }}>{step} of {total}</p>
      </div>
      <h1 className="sr-only">{name}</h1>
      {/* The cluster's canvas leaves room for blobs around the centre; a
          single blob doesn't need it, so trim the space above and below. */}
      <div aria-hidden="true" style={{ margin: '-40px -28px -52px' }}>
        <BlobCluster key={facet} traits={[{ facet, word: name, strength: 2 }]} hueOf={() => colour} onSelect={() => {}} labelsInside readability="light" />
      </div>
      <div style={{ textAlign: 'center' }}>
        <TraitLibraryLink facet={facet} />
        <h2 style={{ ...type.display4, color: '#262420', margin: '8px 0 0' }}>{question}</h2>
        <p style={{ ...type.meta, margin: '6px auto 20px', maxWidth: 300 }}>{purpose}</p>
      </div>
    </>
  )
}
