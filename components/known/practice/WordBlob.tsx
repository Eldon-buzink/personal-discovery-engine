'use client'

// The report's grammar for the reviews (NEXT_PUBLIC_REVIEW_FINDINGS): a soft
// blob in the trait's hue with the trait's word inside, in italic serif.
// Still (a seeded shape from the blob engine, the page's one shared blur
// filter via DayBlob); fill means counted, settle means recorded, faint means
// not enough yet. Requires <DayBlobDefs /> on the page.

import type { CSSProperties, ReactNode } from 'react'
import { DayBlob, type DayBlobState } from './DayBlob'
import type { HSL } from '@/lib/known/blobColour'

export function WordBlob({ seed, colour, word, size, box, state = 'filled', strength, index = 0, animate = false, settle = false, caption, style }: {
  seed: string
  colour: HSL
  word: string
  size: number
  /** The height the blob is centred in, so blobs of different sizes in a row share one caption line. */
  box?: number
  state?: DayBlobState
  strength?: number
  index?: number
  animate?: boolean
  settle?: boolean
  /** A small line under the blob ("Your report", "9 of 10 days"). */
  caption?: ReactNode
  style?: CSSProperties
}) {
  const font = Math.max(13, Math.min(26, size * 0.2))
  return (
    <figure style={{ margin: 0, display: 'inline-flex', flexDirection: 'column', alignItems: 'center', ...style }}>
      <span style={{ position: 'relative', width: size, height: size, display: 'block', margin: box && box > size ? `${(box - size) / 2}px 0` : undefined }}>
        <DayBlob seed={seed} colour={colour} size={size} state={state} strength={strength} index={index} animate={animate} settle={settle} style={{ position: 'absolute', inset: 0 }} />
        <span className="font-trait italic font-semibold" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: font, lineHeight: 1.1, color: '#262420', textAlign: 'center', padding: 4 }}>{word}</span>
      </span>
      {caption && <figcaption style={{ fontSize: 13, color: '#8C8A83', marginTop: 4, textAlign: 'center' }}>{caption}</figcaption>}
    </figure>
  )
}
