'use client'

// Report lab: the pieces the loop boards share. A board shows real lab
// pages in iframes at 390 and at 1280 (half size); each page reports its
// content height (useLabFrame) so the iframes fit. ?t=<ms> on a page pauses
// every animation at that moment, for the 3 frames. Lab only.

import { useEffect, useState, type ReactNode } from 'react'
import { type, color } from '@/lib/design/type'

/** On a lab page: pause every animation at t ms, and tell the board the content height. */
export function useLabFrame(t: number | null, id: string | null) {
  useEffect(() => {
    if (t === null) return
    const raf = requestAnimationFrame(() => {
      for (const a of document.getAnimations()) { a.pause(); a.currentTime = t }
    })
    return () => cancelAnimationFrame(raf)
  }, [t])
  useEffect(() => {
    if (!id || window.parent === window) return
    const post = () => window.parent.postMessage({ loopFrame: id, height: Math.ceil((document.querySelector('main > div')?.getBoundingClientRect().bottom ?? 0) + window.scrollY + 64) }, window.location.origin)
    post()
    const ro = new ResizeObserver(post)
    ro.observe(document.body)
    return () => ro.disconnect()
  }, [id])
}

/** On a board: the heights the iframes reported. */
export function useFrameHeights() {
  const [h, setH] = useState<Record<string, number>>({})
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || typeof e.data?.loopFrame !== 'string') return
      setH((prev) => (prev[e.data.loopFrame] === e.data.height ? prev : { ...prev, [e.data.loopFrame]: e.data.height }))
    }
    window.addEventListener('message', on)
    return () => window.removeEventListener('message', on)
  }, [])
  return h
}

const withId = (src: string, id: string) => `${src}${src.includes('?') ? '&' : '?'}id=${id}`

export function Phone({ src, id, heights, label = '390', clip }: { src: string; id: string; heights: Record<string, number>; label?: string; clip?: number }) {
  const h = clip ?? heights[id] ?? 900
  return (
    <div style={{ width: 390, flexShrink: 0 }}>
      <p style={{ ...type.meta, margin: '0 0 6px' }}>{label}</p>
      <iframe title={`${label}: ${src}`} src={withId(src, id)} loading="lazy" style={{ width: 390, height: h, border: '1px solid #DAD3C3', borderRadius: 16, background: color.bg, display: 'block' }} />
    </div>
  )
}

export function Desktop({ src, id, heights, label = '1280, shown at half size' }: { src: string; id: string; heights: Record<string, number>; label?: string }) {
  const h = heights[id] ?? 800
  return (
    <div style={{ width: 640, flexShrink: 0 }}>
      <p style={{ ...type.meta, margin: '0 0 6px' }}>{label}</p>
      <div style={{ width: 640, height: h / 2, overflow: 'hidden', border: '1px solid #DAD3C3', borderRadius: 12 }}>
        <iframe title={`${label}: ${src}`} src={withId(src, id)} loading="lazy" style={{ width: 1280, height: h, border: 0, transform: 'scale(0.5)', transformOrigin: '0 0', background: color.bg, display: 'block' }} />
      </div>
    </div>
  )
}

export const frameLabel = (t: number) => (t >= 5000 ? 'At rest' : `${t} ms`)

export const BoardH2 = ({ children }: { children: ReactNode }) => <h2 style={{ ...type.display3, color: color.ink, margin: '64px 0 0' }}>{children}</h2>
export const BoardH3 = ({ children }: { children: ReactNode }) => <h3 style={{ ...type.display4, color: color.ink, margin: 0 }}>{children}</h3>
export const BoardNote = ({ children }: { children: ReactNode }) => <p style={{ ...type.body, color: color.body, margin: '4px 0 14px', maxWidth: 820 }}>{children}</p>
