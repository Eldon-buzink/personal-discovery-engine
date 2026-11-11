'use client'

import type { CSSProperties } from 'react'
import { type } from '@/lib/design/type'

// The intro before each branch's questions (environment, energy, working
// style, relationships, direction). One layout for all five: the section
// name is the heading, a short lead line under it, what you'll get, then
// the button and how many questions it takes.

const cream = '#F7F4ED'
const charcoal = '#262420'
const charcoalSoft = '#56534D'

// Entrance: the shared curve and entrance duration; reduced motion is
// handled globally in app/globals.css.
const enter = (delay: number): CSSProperties => ({
  animation: 'fadeIn var(--dur-enter) var(--ease) both',
  animationDelay: `${delay}ms`,
})

export interface BranchIntroProps {
  section: string
  lead: string
  body: string
  questions: number
  onStart: () => void
}

export default function BranchIntro({ section, lead, body, questions, onStart }: BranchIntroProps) {
  return (
    <main style={{ background: cream, minHeight: '100vh', padding: '64px 24px' }}>
      <div style={{ maxWidth: 480, margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <span style={{ ...enter(0), fontFamily: 'var(--font-display)', fontSize: 15, color: '#8C8A83', marginBottom: 40 }}>Bearing</span>

        <h1 style={{ ...type.display2, ...enter(100), color: charcoal, margin: '0 0 14px', textWrap: 'balance' } as CSSProperties}>{section}</h1>

        <p style={{ ...type.display4, ...enter(200), color: charcoalSoft, margin: '0 0 20px', maxWidth: 420 }}>{lead}</p>

        <p style={{ ...type.body, ...enter(300), color: charcoalSoft, margin: '0 0 36px', maxWidth: 420 }}>{body}</p>

        <div style={{ ...enter(400), width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            onClick={onStart}
            style={{
              ...type.ui, fontSize: 15, width: '100%', background: charcoal, color: cream,
              padding: '16px 24px', borderRadius: 9999, border: 'none', cursor: 'pointer',
            }}
          >
            Start this section
          </button>
          <p style={{ ...type.meta, margin: 0 }}>Around {questions} questions</p>
        </div>
      </div>
    </main>
  )
}
