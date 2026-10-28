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

export default function AffirmationCard({ facet, word, direction }: { facet: string; word: string; direction: Direction | null }) {
  const line = affirmationFor(facet, direction)
  if (!line) return null
  const colour = CLUSTER_COLOURS[domainOf(facet) ?? 'Neuroticism']
  return (
    <section aria-label="For today" style={{ padding: 18, borderRadius: 14, background: '#FFFFFF', border: '1px solid #E5E1D5', marginBottom: 14 }}>
      <p style={{ ...type.meta, margin: '0 0 2px', textAlign: 'center' }}>For today</p>
      <div style={{ margin: '-8px -18px 0' }} aria-hidden="true">
        <BlobCluster traits={[{ facet, word, strength: 2 }]} hueOf={() => colour} onSelect={() => {}} labelsInside readability="light" />
      </div>
      <p className="sr-only">{word}</p>
      <p style={{ ...type.display4, color: '#262420', margin: 0, textAlign: 'center' }}>{line}</p>
    </section>
  )
}
