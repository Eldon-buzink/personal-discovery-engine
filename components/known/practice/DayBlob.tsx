'use client'

// Blobs as units of data for the reviews and the check-in
// (NEXT_PUBLIC_REVIEW_FINDINGS). One blob is one day (or one trait).
//
//  - Still: a seeded shape from the blob engine (Catmull-Rom path, the same
//    profile generator), computed once. No animation loop.
//  - One shared blur filter per page: render <DayBlobDefs /> once; every
//    blob references it (no filter per blob).
//  - States: filled (the day counts toward what is shown), hollow (another
//    day, a faint outline), faint (not enough data yet).
//  - Motion vocabulary: "fill" means counted (fill-opacity rises, 400 ms,
//    ease-out, staggered 40 ms, at most 8 staggered), "settle" means
//    recorded (one short ease-out scale), "fade" means not enough yet.
//    Entrance only, nothing loops. Reduced motion: final state at once.

import { useMemo, type CSSProperties } from 'react'
import { buildPointMotionProfile, generateAnimatedBlobPath, hashSeed } from '@/lib/blobs'
import { hslCss, type HSL } from '@/lib/known/blobColour'

export const DAY_BLOB_FILTER = 'day-blob-blur'
export const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
export const STAGGER_MS = 40
export const STAGGER_MAX = 8

/** The page's one blur filter and the entrance keyframes. Render once per page. */
export function DayBlobDefs() {
  return (
    <>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
        <defs>
          <filter id={DAY_BLOB_FILTER} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="1.6" />
          </filter>
        </defs>
      </svg>
      <style>{`
        @keyframes dayBlobFill { from { fill-opacity: 0; } to { fill-opacity: var(--fo); } }
        @keyframes dayBlobFade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes dayBlobSettle { 0% { transform: scale(1.12); } 100% { transform: scale(1); } }
        .day-blob-fill { animation: dayBlobFill 400ms ${EASE} both; }
        .day-blob-fade { animation: dayBlobFade 400ms ${EASE} both; }
        .day-blob-settle { animation: dayBlobSettle 450ms ${EASE} both; transform-origin: center; transform-box: fill-box; }
        .day-blob-fill.day-blob-settle { animation: dayBlobFill 400ms ${EASE} both, dayBlobSettle 450ms ${EASE} both; }
        .day-ui-fade { transition: opacity 300ms ${EASE}; }
        @media (prefers-reduced-motion: reduce) { .day-blob-fill, .day-blob-fade, .day-blob-settle, .day-blob-fill.day-blob-settle { animation: none; } .day-ui-fade { transition: none; } }
      `}</style>
    </>
  )
}

export type DayBlobState = 'filled' | 'hollow' | 'faint'

export function DayBlob({ seed, colour, size = 22, state = 'filled', strength, index = 0, animate = false, settle = false, label, style }: {
  seed: string
  colour: HSL
  size?: number
  state?: DayBlobState
  /** For a filled blob: how strong its colour is, 0 to 1 (a level, not a count). */
  strength?: number
  /** Position in a group, for the stagger. */
  index?: number
  /** Play the entrance (fill or fade) when mounted. */
  animate?: boolean
  /** Play the one short settle (the answer was recorded). */
  settle?: boolean
  label?: string
  style?: CSSProperties
}) {
  const d = useMemo(() => {
    const profile = buildPointMotionProfile(hashSeed(seed), 8)
    return generateAnimatedBlobPath(50, 50, 34, profile, 0.16, (hashSeed(seed) % 1000) / 100)
  }, [seed])
  const delay = `${Math.min(index, STAGGER_MAX - 1) * STAGGER_MS}ms`
  // faint: a soft, pale blob (not enough yet / not chosen); hollow: an outline (another day).
  const fo = state === 'filled' ? (strength === undefined ? 0.88 : 0.2 + 0.75 * Math.max(0, Math.min(1, strength))) : state === 'faint' ? 0.28 : 0
  const cls = [animate ? (state === 'filled' ? 'day-blob-fill' : 'day-blob-fade') : '', settle ? 'day-blob-settle' : ''].join(' ').trim()
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ overflow: 'visible', flexShrink: 0, ...style }}>
      <path
        d={d}
        className={cls || undefined}
        filter={`url(#${DAY_BLOB_FILTER})`}
        fill={hslCss(colour)}
        fillOpacity={fo}
        stroke={state === 'hollow' ? hslCss(colour, 0, -8) : 'none'}
        strokeOpacity={0.75}
        strokeWidth={state === 'hollow' ? 5 : 0}
        style={{ ['--fo' as string]: fo, animationDelay: animate || settle ? delay : undefined }}
      />
    </svg>
  )
}
