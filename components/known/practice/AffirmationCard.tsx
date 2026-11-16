'use client'

// The practice home's daily line (option A from /report/lab/affirmation): one
// trait a day from the ones a person follows, as the report's blob with the
// trait word inside, and a short affirmation in the direction their report
// found (lib/known/affirmations.ts). The blob drifts on the shared clock
// (BlobCluster) and holds still under reduced motion.

import { BlobCluster } from '@/components/known/report/BlobCluster'
import { CLUSTER_COLOURS } from '@/lib/known/blobColour'
import { domainOf } from '@/lib/known/traitOrder'
import { affirmationFor, type Direction } from '@/lib/known/affirmations'
import { type } from '@/lib/design/type'
import { useEffect, useState, type CSSProperties } from 'react'
import { readNotice } from '@/lib/known/reviewNotice'
import { PRACTICE_INSIGHT } from '@/lib/known/practiceFlags'

export default function AffirmationCard({ facet, word, direction }: { facet: string; word: string; direction: Direction | null }) {
  // With the insight reviews on, the Notice from this trait's latest review
  // replaces the fixed line (lib/known/reviewNotice.ts). Read after mount:
  // it lives in this browser.
  const [notice, setNotice] = useState<string | null>(null)
  useEffect(() => { if (PRACTICE_INSIGHT) setNotice(readNotice(facet)?.notice ?? null) }, [facet])
  const line = notice ?? affirmationFor(facet, direction)
  if (!line) return null
  const colour = CLUSTER_COLOURS[domainOf(facet) ?? 'Neuroticism']
  return (
    // Straight on the page, no card (owner feedback 2026-11-14): the blob
    // and the line are the whole thing.
    <section aria-label="For today" style={{ padding: '4px 0 0', marginBottom: 28 }}>
      <p style={{ ...type.meta, margin: '0 0 2px', textAlign: 'center' }}>For today</p>
      <div style={{ margin: '-8px 0 0' }} aria-hidden="true">
        <BlobCluster traits={[{ facet, word, strength: 2 }]} hueOf={() => colour} onSelect={() => {}} labelsInside readability="light" />
      </div>
      <p className="sr-only">{word}</p>
      <p style={{ ...type.display4, color: '#262420', margin: '0 auto', maxWidth: 400, textAlign: 'center', textWrap: 'balance' } as CSSProperties}>{line}</p>
      {notice && <p style={{ ...type.meta, margin: '8px 0 0', textAlign: 'center' }}>From your last review</p>}
    </section>
  )
}
