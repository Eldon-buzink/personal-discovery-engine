'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { trackPinterestLead } from '@/app/actions/trackPinterestLead'
import { readConsent, trackMetaEvent } from '@/lib/consent'
import { type } from '@/lib/design/type'

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void
  }
}

// No user/session id exists yet this early in the funnel — generate and
// persist one so the Pinterest lead event (and any later re-fires) has a
// stable identifier to hash.
const ANON_ID_KEY = 'known_anon_id'
function getOrCreateAnonId(): string {
  let id = localStorage.getItem(ANON_ID_KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(ANON_ID_KEY, id)
  }
  return id
}

// Entrances: the shared curve and entrance duration (reduced motion is
// handled globally in app/globals.css).
function enter(delayMs: number): CSSProperties {
  return { animation: 'fadeIn var(--dur-enter) var(--ease) both', animationDelay: `${delayMs}ms` }
}

const cream = '#F7F4ED'
const charcoal = '#262420'
const charcoalSoft = '#56534D'
const line = '#E5E1D5'
const accent = '#3D6B5C'

const points = [
  { title: 'Built on real psychology', text: 'The model researchers have tested for decades. No made-up categories.' },
  { title: 'Your answers stay yours', text: 'Nothing is shared or sold.' },
  { title: 'Go at your own pace', text: 'Stop any time. We keep your place for 30 days.' },
]

export default function OnboardingClient() {
  const router = useRouter()
  const [exiting, setExiting] = useState(false)
  // Back from "Finish later" while signed in (app/assessment/page.tsx).
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    setSaved(new URLSearchParams(window.location.search).get('saved') === '1')
  }, [])

  function handleStart() {
    setExiting(true)

    // Ad measurement only with consent (lib/consent.ts). Meta Pixel:
    // assessment-start Lead. event_id lets a future server-side Lead event
    // (Conversions API) dedupe against this browser-side one.
    trackMetaEvent('Lead', { content_name: 'ipip_neo_120_start' }, { eventID: crypto.randomUUID() })

    // Pinterest Conversions API — server-side only, PINTEREST_CONVERSIONS_TOKEN
    // never reaches the browser. No email yet, so hash the anonymous id. The
    // server action checks the consent cookie again before sending.
    if (readConsent() === 'granted') trackPinterestLead(getOrCreateAnonId()).catch(() => {})

    setTimeout(() => {
      sessionStorage.setItem('known_from', 'onboarding')
      router.push('/assessment')
    }, 200)
  }

  return (
    <main
      className="onboarding-page"
      style={{
        background: cream,
        minHeight: '100vh',
        padding: '64px 24px 0',
        transition: 'opacity var(--dur-ui) var(--ease), transform var(--dur-ui) var(--ease)',
        opacity: exiting ? 0 : 1,
        transform: exiting ? 'translateY(-12px)' : 'none',
      }}
    >
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        {saved && (
          <div role="status" style={{ background: '#FFFFFF', border: `1px solid ${line}`, borderRadius: 14, padding: '16px 20px', textAlign: 'center', marginBottom: 32 }}>
            <p style={{ ...type.ui, color: charcoal, margin: 0 }}>Saved. Your place is kept on your account.</p>
            <p style={{ ...type.meta, margin: '4px 0 0' }}>Sign in on any device and you&apos;ll continue where you stopped.</p>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          <span style={{ ...enter(0), fontFamily: 'var(--font-display)', fontSize: 15, color: '#8C8A83' }}>Bearing</span>
          <h1 style={{ ...type.display2, ...enter(100), color: charcoal, margin: '40px 0 14px', textWrap: 'balance' } as CSSProperties}>
            There&apos;s no wrong way to answer.
          </h1>
          <p style={{ ...type.display4, ...enter(200), color: charcoalSoft, margin: '0 0 20px', maxWidth: 420 }}>
            You&apos;re here because something isn&apos;t quite clicking. Not a crisis, just a feeling that you make choices without really knowing why.
          </p>
          <p style={{ ...type.body, ...enter(300), color: charcoalSoft, margin: '0 0 36px', maxWidth: 420 }}>
            You&apos;ll read 120 short statements and say how well each one fits you. From your answers, you get a clear picture of how you work. No types, no scores, no label to live up to.
          </p>
        </div>

        <ol style={{ ...enter(400), listStyle: 'none', padding: 0, margin: '0 0 36px', background: '#FFFFFF', border: `1px solid ${line}`, borderRadius: 16 }}>
          {points.map((p, i) => (
            <li key={p.title} style={{ display: 'flex', gap: 14, alignItems: 'flex-start', padding: '18px 20px', borderTop: i ? `1px solid ${line}` : 'none' }}>
              <span aria-hidden style={{ ...type.ui, fontSize: 13, width: 24, height: 24, borderRadius: 9999, border: `1px solid ${line}`, color: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>{i + 1}</span>
              <div>
                <p style={{ ...type.ui, fontSize: 15, color: charcoal, margin: '0 0 2px' }}>{p.title}</p>
                <p style={{ ...type.body, fontSize: 15, color: charcoalSoft, margin: 0 }}>{p.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* On phones the page runs taller than the screen, so the button is
          pinned to the bottom (opaque at once, no entrance). From 640px it
          sits in the flow under the list and fades in with the rest. */}
      <div className="onboarding-cta">
        <div className="onboarding-cta-inner">
          <button
            type="button"
            onClick={handleStart}
            style={{ ...type.ui, fontSize: 15, width: '100%', background: charcoal, color: cream, padding: '16px 24px', borderRadius: 9999, border: 'none', cursor: 'pointer' }}
          >
            Start
          </button>
          <p style={{ ...type.meta, margin: 0, textAlign: 'center' }}>Takes most people 12 to 15 minutes, in one go or several</p>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .onboarding-page { padding-bottom: 150px !important; }
        .onboarding-cta { position: fixed; left: 0; right: 0; bottom: 0; background: ${cream}; border-top: 1px solid ${line}; z-index: 50; }
        .onboarding-cta-inner { max-width: 480px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px; padding: 16px 24px calc(16px + env(safe-area-inset-bottom)); }
        @media (min-width: 640px) {
          .onboarding-page { padding-bottom: 64px !important; }
          .onboarding-cta { position: static; background: none; border: 0; animation: fadeIn var(--dur-enter) var(--ease) 500ms both; }
          .onboarding-cta-inner { padding: 0; }
        }
      ` }} />
    </main>
  )
}
