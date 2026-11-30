'use client'

/**
 * /start/{facet} on the main landing's structure (owner, 2026-11-11: "structure
 * them similar to the main landingpage, but still targetted towards their own
 * specific goal"). Same sections and type as app/(home): the hero with the
 * eight drifting blobs, the problems in the "Stuck" layout (no tabs: one
 * topic per page), what the result gives, the tracker steps for this one
 * trait, the FAQ, and a close. Every button goes to the quick check.
 *
 * Shown first in the lab (/report/lab/start/{slug}); the real page switches
 * once the owner has compared them.
 */

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CURATED_HUES } from '@/lib/blobs'
import { useEnterOnce } from '@/lib/design/motion'
import { css } from '@/lib/design/type'
import { createClient } from '@/lib/supabase/client'
import { fetchIsPaid } from '@/lib/known/paywall'
import { MINI_ASSESSMENT_SLUG_TO_FACET, type MiniAssessmentSlug } from '@/lib/known/miniAssessmentScoring'
import { LANDING_COPY, LANDING_SOUND_FAMILIAR, type LandingAngle } from '@/lib/known/miniAssessmentLanding'
import { facetTraitWords } from '@/lib/known/scoring'
import { buildJourneyExample } from '@/lib/known/journeyExample'
import type { CheckInOptionId } from '@/lib/known/checkInOptions'
import { practiceFixtureFor } from '@/app/(site)/landing/landingPracticeFixture'
import CheckInAnswerRows from '@/components/known/practice/CheckInAnswerRows'
import { HERO_CSS, HeroBlobs } from '@/app/(home)/_landing/V3Client'
import { MiniBlob, problemsCSS } from '@/app/(home)/_landing/Problems'
import { trackerCSS } from '@/app/(home)/_landing/Tracker'
import WeeklyReadExample from '@/app/(home)/_landing/WeeklyReadExample'
import Faq from '@/app/(home)/_landing/Faq'

const ink = '#262420'
const soft = '#56534D'

// One hue per page, from the brand palette: amber, periwinkle, green.
const HUE: Record<MiniAssessmentSlug, number> = { discipline: CURATED_HUES[1], anxiety: CURATED_HUES[5], values: CURATED_HUES[2] }

const NOTES = ['6 statements', 'About 2 minutes', 'No account needed']

// What each page is about, in plain words: never the science name
// (Self-Discipline, Liberalism) the quick check is scored on.
const TOPIC: Record<MiniAssessmentSlug, string> = { discipline: 'Discipline', anxiety: 'Worry', values: 'Values' }

// Only what differs from the main landing: a shorter hero (the ad pages have
// a wordmark header, not the floating nav), the result words, two tracker
// steps instead of three, and the close.
const START_CSS = `
  .sv3 .v3-hero{min-height:min(760px,100svh);padding:96px 24px 104px;}
  .sv3 .v3-h1 span{font-size:clamp(24px,2.6vw,34px);line-height:1.25;letter-spacing:-0.01em;margin-top:18px;}
  .sv3-familiar{padding-top:56px;}
  .sv3-quotes{list-style:none;margin:48px auto 0;padding:0 28px;max-width:720px;background:#fff;border:1px solid #E5E1D5;border-radius:20px;}
  .sv3-quotes li{display:flex;align-items:center;gap:20px;padding:24px 0;text-align:left;}
  .sv3-quotes li + li{border-top:1px solid #E5E1D5;}
  .sv3-quotes .p2-blob{width:44px;height:44px;flex:none;margin:0;}
  .sv3-quotes p{${css.display4}color:${ink};margin:0;text-wrap:pretty;}
  .sv3-words{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px;max-width:860px;margin:64px auto 0;}
  .sv3-word{text-align:center;}
  .sv3-word .p2-blob{width:72px;height:72px;margin:0 auto 20px;}
  .sv3-word strong{${css.traitWord}font-size:30px;color:${ink};display:block;}
  .sv3-word span{${css.meta}display:block;margin-top:6px;}
  .sv3 .tr-steps{grid-template-columns:repeat(2,minmax(0,1fr));max-width:860px;margin-left:auto;margin-right:auto;}
  .sv3-close{padding:0 24px 120px;text-align:center;}
  .sv3-close h2{font-family:var(--font-display);font-weight:400;font-size:clamp(34px,4.2vw,52px);line-height:1.08;letter-spacing:-0.025em;margin:0;color:${ink};text-wrap:balance;}
  .sv3-close p{${css.body}font-size:18px;color:${soft};max-width:560px;margin:20px auto 0;text-wrap:balance;}
  .sv3-close .p2-cta{margin-top:32px;}
  .sv3-full{${css.meta}display:inline-flex;align-items:center;min-height:44px;color:${soft};text-decoration:underline;text-underline-offset:3px;}
  @media(max-width:900px){ .sv3 .tr-steps{grid-template-columns:minmax(0,1fr);} }
  @media(max-width:640px){
    .sv3 .v3-hero{padding:56px 16px 48px;}
    .sv3 .v3-h1 span{margin-top:12px;}
    .sv3-familiar{padding-top:32px;}
    .sv3-quotes{margin-top:32px;padding:0 20px;}
    .sv3-quotes li{gap:16px;padding:20px 0;}
    .sv3-quotes .p2-blob{width:36px;height:36px;}
    .sv3-words{gap:8px;margin-top:40px;}
    .sv3-word .p2-blob{width:48px;height:48px;margin:0 auto 12px;}
    .sv3-word strong{font-size:21px;}
    .sv3-close{padding:0 16px 72px;}
    .sv3-close p{font-size:16px;}
  }
`

const arrow = <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9.5M8.5 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
const tick = <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7.4l2.6 2.6L11 4.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

function QuickCheckButton({ href }: { href: string }) {
  return <Link href={href} className="v3-btn">Start the quick check {arrow}</Link>
}

export default function StartV3Client({ slug, angle }: { slug: MiniAssessmentSlug; angle: LandingAngle }) {
  const router = useRouter()
  const facet = MINI_ASSESSMENT_SLUG_TO_FACET[slug]
  const label = TOPIC[slug]
  const copy = LANDING_COPY[slug][angle]
  const familiar = LANDING_SOUND_FAMILIAR[slug]
  const words = facetTraitWords(facet)
  const hue = HUE[slug]
  const href = `/mini-assessment/${slug}`
  const ex = useMemo(() => buildJourneyExample({ ...practiceFixtureFor(facet), directional: false }), [facet])
  const [answer, setAnswer] = useState<CheckInOptionId | null>(ex.checkIn.selected)
  const heroRef = useEnterOnce<HTMLDivElement>()
  const familiarRef = useEnterOnce<HTMLDivElement>()
  const wordsRef = useEnterOnce<HTMLDivElement>()
  const stepsRef = useEnterOnce<HTMLDivElement>()
  const closeRef = useEnterOnce<HTMLDivElement>()
  const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` })

  // A paid user (old ad link, shared URL) goes to their practice once the
  // check comes back; nobody else waits for it.
  useEffect(() => {
    createClient().auth.getUser().then(async ({ data: { user } }) => {
      if (user && (await fetchIsPaid(user.id))) router.replace('/practice')
    })
  }, [router])

  return (
    <div className="v3 sv3">
      <style dangerouslySetInnerHTML={{ __html: HERO_CSS + problemsCSS + trackerCSS + START_CSS }} />
      <main>
        <section className="v3-hero">
          <HeroBlobs />
          <div ref={heroRef} className="v3-copy">
            <p className="v3-eyebrow v3-in">{label} quick check</p>
            <h1 className="v3-h1 v3-in" style={d(80)}>
              {copy.headline}<span>See where you lean in two minutes.</span>
            </h1>
            <p className="v3-sub v3-in" style={d(160)}>{copy.subhead}</p>
            <div className="v3-ctas v3-in" style={d(240)}><QuickCheckButton href={href} /></div>
            <ul className="v3-note v3-in" style={d(300)} aria-label="Before you start">
              {NOTES.map((n) => <li key={n}>{tick}{n}</li>)}
            </ul>
          </div>
        </section>

        <section className="pv sv3-familiar">
          <div ref={familiarRef} className="pv-wrap">
            <div className="p2-head">
              <h2 className="pv-in">Sound familiar?</h2>
              <p className="pv-intro pv-in" style={d(100)}>{familiar.subtitle}</p>
            </div>
            <ul className="sv3-quotes">
              {familiar.cards.map((c, n) => (
                <li key={c.title} className="pv-in" style={d(200 + n * 90)}>
                  <MiniBlob hue={hue} seed={`start-${slug}-${n}`} className="p2-blob" blur={1.6} />
                  <p>&ldquo;{c.line}&rdquo;</p>
                </li>
              ))}
            </ul>
            <div className="p2-foot pv-in">
              <p className="p2-bridge">
                This is a personality read, not a diagnosis. Everyone sits somewhere on {lower(label)}, and neither end is wrong.
              </p>
              <div className="p2-cta">
                <QuickCheckButton href={href} />
                <p className="p2-time">About 2 minutes</p>
              </div>
            </div>
          </div>
        </section>

        {words && (
          <section className="pv" style={{ paddingTop: 136 }}>
            <div ref={wordsRef} className="pv-wrap" style={{ textAlign: 'center' }}>
              <h2 className="pv-in">One word for where you sit.</h2>
              <p className="pv-intro pv-in" style={d(100)}>
                Your result names where you lean on {lower(label)}, and what that tends to look like in your days.
              </p>
              <div className="sv3-words">
                {([['low', words.low, 'One end'], ['mid', words.mid, 'The middle'], ['high', words.high, 'The other end']] as const).map(([k, w, where], n) => (
                  <div key={k} className="sv3-word pv-in" style={d(200 + n * 90)}>
                    <MiniBlob hue={hue} seed={`start-${slug}-word-${k}`} className="p2-blob" blur={3.6} />
                    <strong>{w}</strong>
                    <span>{where}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="tr">
          <div className="tr-wrap">
            <div ref={stepsRef}>
              <h2 className="tr-in">Then notice it, one evening at a time.</h2>
              <p className="tr-intro tr-in" style={d(100)}>
                After the quick check you can add {lower(label)} to your evening check-in. Your own answers show how it plays out.
              </p>
              <div className="tr-steps">
                <div className="tr-step">
                  <div className="tr-text tr-in" style={d(0)}>
                    <span className="tr-num" aria-hidden="true">1</span>
                    <h3>One question at the end of the day.</h3>
                    <p>About how it showed up today, while you still remember. Try it.</p>
                  </div>
                  <div className="tr-ui tr-in" style={d(120)}>
                    <p className="tr-q">{ex.checkIn.question}</p>
                    <CheckInAnswerRows options={ex.checkIn.options} selected={answer} onSelect={setAnswer} />
                  </div>
                </div>
                <div className="tr-step">
                  <div className="tr-text tr-in" style={d(120)}>
                    <span className="tr-num" aria-hidden="true">2</span>
                    <h3>A short read each week.</h3>
                    <p>After a few check-ins, you see how the week went.</p>
                  </div>
                  <div className="tr-ui tr-in" style={d(240)}><WeeklyReadExample facet={facet} /></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <Faq />

        <section className="sv3-close">
          <div ref={closeRef}>
            <h2 className="pv-in">Start with one trait.</h2>
            <p className="pv-in" style={d(100)}>
              Six statements give you a first read. The full assessment covers all 30 traits, whenever you want the whole picture.
            </p>
            <div className="p2-cta pv-in" style={d(200)}>
              <QuickCheckButton href={href} />
              <Link href="/onboarding" className="sv3-full">Or take the full assessment</Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
