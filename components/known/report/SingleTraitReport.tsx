'use client'

// Lab: the report's first section with one blob at a time (/report/lab/single).
//
// - Every discovered trait is listed (5 free, up to 30), grouped by area,
//   strongest first within an area. Picking one changes the blob and the
//   text beside it; it starts on the most pronounced trait.
// - Wide screens: the list sits on the left, sticky, the blob and text on
//   the right.
// - Phones: no long list. With more than six traits you pick an area first
//   (one row of area chips), then one of its traits (never more than six
//   chips). Arrows beside the blob and "Next" under the text step through
//   all traits in list order.
// - "Where your traits collide": the curated pairs (lib/known/relationships)
//   where two traits in the same area sit at opposite ends. The trait text
//   links down to it when the shown trait is part of one.
// - The shown trait is kept in the URL (?trait=<word>) with replaceState.

import { useEffect, useMemo, useRef, useState } from 'react'
import { evidenceSentence, type FiredRelationship } from '@/lib/known/relationships'
import { type } from '@/lib/design/type'
import { hslCss, type HSL } from '@/lib/known/blobColour'
import { AI_LINE, CLUSTERS, clusterLabel, slugify } from '@/lib/known/clusters'
import { BlobCluster } from './BlobCluster'
import { TraitEvidence } from './EvidencePanels'
import { blobStops } from '@/lib/known/blobColour'
import { buildPointMotionProfile, generateAnimatedBlobPath, hashSeed } from '@/lib/blobs'
import { mostPronounced, type ReportTrait } from './PaidFirstSection'

const ink = '#262420'
const soft = '#56534D'
const line = '#E5E1D5'
const MAX_CHIPS = 6
const TOTAL = 30

export function SingleTraitReport({ traits, responses, tensions, onAdd, added = [] }: {
  traits: ReportTrait[]
  responses: Map<number, number>
  /** Fired tensions among these traits (each pair once). */
  tensions: FiredRelationship[]
  onAdd?: (facet: string) => void
  added?: string[]
}) {
  // List order: areas in their usual order, strongest first inside each.
  const groups = useMemo(
    () => CLUSTERS.map((c) => ({ cluster: c, traits: mostPronounced(traits.filter((t) => t.cluster === c)) })).filter((g) => g.traits.length > 0),
    [traits],
  )
  const ordered = useMemo(() => groups.flatMap((g) => g.traits), [groups])
  const byFacet = useMemo(() => new Map(traits.map((t) => [t.facet, t])), [traits])

  const [selected, setSelected] = useState<string>(() => mostPronounced(traits)[0]?.facet ?? '')
  const [area, setArea] = useState<string>(() => byFacet.get(selected)?.cluster ?? groups[0]?.cluster ?? '')
  const topRef = useRef<HTMLDivElement>(null)

  // Start from ?trait= when it names one of these traits; reset when the set changes.
  const key = traits.map((t) => t.facet).join('|')
  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get('trait')
    const fromUrl = slug ? traits.find((t) => slugify(t.word) === slug) : undefined
    const start = fromUrl ?? mostPronounced(traits)[0]
    if (start) { setSelected(start.facet); setArea(start.cluster) }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps

  const current = byFacet.get(selected) ?? ordered[0]
  if (!current) return null
  const idx = ordered.findIndex((t) => t.facet === current.facet)
  const prev = ordered[(idx - 1 + ordered.length) % ordered.length]
  const next = ordered[(idx + 1) % ordered.length]

  function pick(facet: string, scroll = false) {
    const t = byFacet.get(facet)
    if (!t) return
    setSelected(facet)
    setArea(t.cluster)
    const u = new URL(window.location.href)
    u.searchParams.set('trait', slugify(t.word))
    window.history.replaceState(null, '', u)
    if (scroll) topRef.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  }

  const areaGroup = groups.find((g) => g.cluster === area) ?? groups[0]
  const chips = traits.length > MAX_CHIPS ? areaGroup.traits : ordered
  const tensionOf = (facet: string) => tensions.find((r) => r.signals.some((s) => s.facet === facet))
  const c = current.content
  const rel = tensionOf(current.facet)
  const other = rel?.signals.find((s) => s.facet !== current.facet)
  const isAdded = added.includes(current.facet)

  return (
    <div className="st">
      <style dangerouslySetInnerHTML={{ __html: ST_CSS }} />

      <div ref={topRef} className="st-grid">
        {/* ── Wide screens: the full list ── */}
        <nav className="st-list" aria-label="Your traits">
          <p style={{ ...type.meta, margin: '0 0 20px' }}>{traits.length < TOTAL ? `${traits.length} of ${TOTAL} traits` : `All ${TOTAL} traits`}</p>
          {groups.map((g) => (
            <div key={g.cluster} className="st-group">
              <p style={{ ...type.meta, margin: '0 0 4px', paddingLeft: 12 }}>{clusterLabel(g.cluster)}</p>
              <ul>
                {g.traits.map((t) => (
                  <li key={t.facet}>
                    <button type="button" className="st-row" aria-current={t.facet === current.facet ? 'true' : undefined} onClick={() => pick(t.facet)}>
                      <span className="st-dot" style={{ background: hslCss(t.colour) }} aria-hidden="true" />
                      <span style={{ ...type.traitWord, fontSize: 18 }}>{t.word}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {traits.length < TOTAL && <p style={{ ...type.meta, margin: '8px 0 0', paddingLeft: 12 }}>{TOTAL - traits.length} more to find as you keep going.</p>}
        </nav>

        <div className="st-main">
          {/* ── Phones: area first, then its traits ── */}
          <div className="st-picker">
            {traits.length > MAX_CHIPS && (
              <div className="st-areas" role="tablist" aria-label="Areas">
                {groups.map((g) => (
                  <button
                    key={g.cluster}
                    type="button"
                    role="tab"
                    aria-selected={g.cluster === areaGroup.cluster}
                    className="st-area"
                    onClick={() => { setArea(g.cluster); pick(g.traits[0].facet) }}
                  >
                    {clusterLabel(g.cluster)} <span className="st-count">{g.traits.length}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="st-chips" role="group" aria-label={traits.length > MAX_CHIPS ? `Traits in ${clusterLabel(areaGroup.cluster)}` : 'Your traits'}>
              {chips.map((t) => (
                <button key={t.facet} type="button" className="st-chip" aria-pressed={t.facet === current.facet} onClick={() => pick(t.facet)}>
                  <span className="st-dot" style={{ background: hslCss(t.colour) }} aria-hidden="true" />
                  <span style={{ ...type.traitWord, fontSize: 16 }}>{t.word}</span>
                </button>
              ))}
            </div>
          </div>

          {/* ── The one blob ── */}
          <div className="st-stage">
            <button type="button" className="st-step" aria-label={`Previous trait: ${prev.word}`} onClick={() => pick(prev.facet)}>
              <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5L5.5 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <div className="st-blob">
              <BlobCluster traits={[current]} hueOf={(t) => t.colour} onSelect={() => {}} overview={false} labelsInside readability="light" />
            </div>
            <button type="button" className="st-step" aria-label={`Next trait: ${next.word}`} onClick={() => pick(next.facet)}>
              <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>
          <p className="st-pos" style={{ ...type.meta }} aria-live="polite">
            {clusterLabel(current.cluster)} · {idx + 1} of {ordered.length}
          </p>

          {/* ── Its text ── */}
          <div key={current.facet} className="st-text">
            <h2 className="st-sr">{current.word}</h2>
            {c ? (
              <>
                <p style={{ ...type.display4, color: soft, margin: '0 0 24px' }}>{c.trait_quote}</p>
                {c.shows_up ? (
                  <>
                    <p style={{ ...type.body, color: soft, margin: '0 0 8px' }}>{c.shows_up}</p>
                    {c.tradeoff && <p style={{ ...type.body, color: soft, margin: '14px 0 8px' }}>{c.tradeoff}</p>}
                  </>
                ) : (c.body ?? c.where_it_shows_up) && <p style={{ ...type.body, color: soft, margin: '0 0 8px' }}>{c.body ?? c.where_it_shows_up}</p>}
                {rel && other && (
                  <p style={{ margin: '12px 0 0' }}>
                    <a href="#collide" className="st-link">Pulls against {other.traitWord}. See where your traits collide</a>
                  </p>
                )}
                <TraitEvidence key={current.facet} t={current} hue={current.colour} responses={responses} hasAnswers={!!(c.body || c.shows_up)} footer={<p style={{ ...type.meta, margin: '8px 0 0' }}>{AI_LINE}</p>} />
                <div className="st-actions">
                  {onAdd && (
                    <button type="button" className="st-pill" aria-pressed={isAdded} onClick={() => onAdd(current.facet)}>
                      {isAdded ? 'Added to practice ✓' : 'Add to practice'}
                    </button>
                  )}
                  <button type="button" className="st-pill st-next" onClick={() => pick(next.facet, true)}>
                    Next: <span style={{ ...type.traitWord, fontSize: 16 }}>{next.word}</span> <span aria-hidden="true">→</span>
                  </button>
                </div>
              </>
            ) : (
              <p style={{ ...type.body, color: soft }}>This trait&rsquo;s text is still being written.</p>
            )}
          </div>
        </div>
      </div>

      {/* ── Where traits collide ── */}
      <section id="collide" className="st-collide">
        <h2 style={{ ...type.display3, color: ink, margin: '0 0 10px' }}>Where your traits collide</h2>
        <p style={{ ...type.body, color: soft, margin: '0 auto', maxWidth: 460 }}>
          {tensions.length > 0
            ? 'Some of your traits sit at opposite ends inside the same area. That pull is often where things feel hardest, and where the most can change.'
            : traits.length < TOTAL
              ? 'Two traits collide when they sit at opposite ends inside the same area. None of yours do so far. More may show up as you find more traits.'
              : 'Two traits collide when they sit at opposite ends inside the same area. None of yours pull that hard against each other.'}
        </p>
        {tensions.length > 0 && (
          <ul className="st-pairs">
            {tensions.map((r) => {
              const [a, b] = r.signals.map((s) => byFacet.get(s.facet)).filter((t): t is ReportTrait => !!t)
              if (!a || !b) return null
              const light: HSL = [b.colour[0], Math.max(0, b.colour[1] - 25), Math.min(92, b.colour[2] + 14)]
              return (
                <li key={r.id} className="st-pair">
                  <PairBlobs a={a} b={b} lightB={light} />
                  <p style={{ margin: '0 0 12px' }}>
                    <span style={{ ...type.traitWord, fontSize: 22, color: ink }}>{a.word}</span>
                    <span style={{ ...type.meta }}> and </span>
                    <span style={{ ...type.traitWord, fontSize: 22, color: ink }}>{b.word}</span>
                  </p>
                  {r.grounding && <p style={{ ...type.display4, color: soft, margin: '0 0 10px' }}>{r.grounding}</p>}
                  <p style={{ ...type.meta, margin: 0 }}>{evidenceSentence(r)}</p>
                  <p className="st-pair-open">
                    <button type="button" className="st-link" onClick={() => pick(a.facet, true)}>Open {a.word}</button>
                    <button type="button" className="st-link" onClick={() => pick(b.facet, true)}>Open {b.word}</button>
                  </p>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}

// Two still blobs that overlap a little: the pair, the second one lighter
// (both traits are in the same area, so they share its colour).
function PairBlobs({ a, b, lightB }: { a: ReportTrait; b: ReportTrait; lightB: HSL }) {
  const shape = (seed: string, cx: number) => generateAnimatedBlobPath(cx, 40, 24, buildPointMotionProfile(hashSeed(seed), 8), 0.3, 0)
  const id = `pair-${a.facet}-${b.facet}`.replace(/\W/g, '')
  return (
    <svg className="st-pair-blobs" width="132" height="80" viewBox="0 0 132 80" aria-hidden="true" style={{ overflow: 'visible' }}>
      <defs>
        {[[`${id}-a`, a.colour], [`${id}-b`, lightB]].map(([gid, col]) => (
          <radialGradient key={gid as string} id={gid as string} cx="45%" cy="40%" r="70%">
            {blobStops(col as HSL).map((st, i) => <stop key={i} offset={st.offset} stopColor={st.color} stopOpacity={st.opacity} />)}
          </radialGradient>
        ))}
        <filter id={`${id}-f`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={3} /></filter>
      </defs>
      <path d={shape(`${b.word}-pair`, 82)} fill={`url(#${id}-b)`} filter={`url(#${id}-f)`} />
      <path d={shape(`${a.word}-pair`, 50)} fill={`url(#${id}-a)`} filter={`url(#${id}-f)`} />
    </svg>
  )
}

const ST_CSS = `
  .st{--st-top:96px;}
  .st-grid{display:grid;grid-template-columns:240px minmax(0,1fr);gap:56px;align-items:start;max-width:1000px;margin:0 auto;}
  .st-list{position:sticky;top:var(--st-top);max-height:calc(100vh - var(--st-top) - 24px);overflow-y:auto;text-align:left;padding:4px 4px 16px 0;}
  .st-list ul{list-style:none;margin:0 0 20px;padding:0;}
  .st-row{display:flex;align-items:center;gap:10px;width:100%;min-height:40px;padding:0 12px;border-radius:10px;border:1px solid transparent;background:none;color:${soft};cursor:pointer;text-align:left;transition:background var(--dur-ui) var(--ease),color var(--dur-ui) var(--ease);}
  .st-row:hover{color:${ink};background:rgba(255,255,255,0.6);}
  .st-row[aria-current="true"]{background:#fff;border-color:${line};color:${ink};}
  .st-dot{width:10px;height:10px;border-radius:999px;flex:none;}
  .st-main{min-width:0;text-align:center;}
  .st-picker{display:none;}
  .st-stage{display:flex;align-items:center;justify-content:center;gap:8px;}
  /* BlobCluster keeps room for blobs around the centre; with one blob that
     is empty space, so trim it top and bottom. */
  .st-blob{flex:1;max-width:460px;margin:-48px 0 -40px;}
  .st-step{width:44px;height:44px;flex:none;border-radius:999px;border:1px solid ${line};background:#fff;color:${ink};display:flex;align-items:center;justify-content:center;cursor:pointer;}
  .st-pos{margin:4px 0 0;}
  .st-text{max-width:480px;margin:28px auto 0;animation:ev-fade var(--dur-ui) var(--ease) both;}
  .st-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;}
  .st-actions{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:20px;}
  .st-pill{min-height:44px;padding:0 16px;border-radius:999px;border:1px solid ${line};background:#fff;color:${ink};cursor:pointer;font-family:var(--font-body);font-size:var(--text-ui);font-weight:500;display:inline-flex;align-items:center;gap:6px;}
  .st-link{display:inline-flex;align-items:center;min-height:44px;padding:0;border:0;background:none;cursor:pointer;color:${ink};font-family:var(--font-body);font-size:var(--text-ui);font-weight:500;text-decoration:underline;text-underline-offset:3px;text-decoration-color:rgba(38,36,32,0.4);}
  .st-collide{max-width:1000px;margin:96px auto 0;padding-top:56px;border-top:1px solid ${line};text-align:center;scroll-margin-top:var(--st-top);}
  .st-pairs{list-style:none;margin:40px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:16px;}
  .st-pair{background:#fff;border:1px solid ${line};border-radius:20px;padding:28px 24px 12px;}
  .st-pair-blobs{display:block;margin:0 auto 12px;}
  .st-pair-open{display:flex;justify-content:center;gap:20px;margin:8px 0 0;}
  .st button:focus-visible,.st a:focus-visible{outline:2px solid ${ink};outline-offset:2px;}
  @media (max-width: 899px){
    .st-grid{grid-template-columns:minmax(0,1fr);gap:0;}
    .st-list{display:none;}
    .st-picker{display:block;margin:0 -16px 8px;}
    .st-areas{display:flex;gap:8px;overflow-x:auto;padding:2px 16px 12px;scrollbar-width:none;}
    .st-areas::-webkit-scrollbar{display:none;}
    .st-area{flex:none;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid ${line};background:transparent;color:${soft};font-family:var(--font-body);font-size:var(--text-ui);font-weight:500;cursor:pointer;white-space:nowrap;}
    .st-area[aria-selected="true"]{background:${ink};border-color:${ink};color:#F7F4ED;}
    .st-count{opacity:0.6;margin-left:2px;}
    .st-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:0 16px;}
    .st-chip{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid transparent;background:none;color:${soft};cursor:pointer;}
    .st-chip[aria-pressed="true"]{background:#fff;border-color:${line};color:${ink};}
    .st-step{width:40px;height:40px;}
    .st-blob{margin:-8px 0 -32px;}
    .st-collide{margin-top:72px;padding-top:40px;}
  }
  @media (prefers-reduced-motion: reduce){ .st-text{animation:none;} }
`
