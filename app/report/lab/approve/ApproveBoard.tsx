'use client'

// Report lab: everything still waiting for a decision, on one page. Each item
// shows today's version and the proposal the way it would look, with a choice
// per item. "Copy my answers" puts the choices on the clipboard to paste back
// into the chat. Choices are kept in this browser only. Lab only.

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { type } from '@/lib/design/type'

const ink = '#262420'
const soft = '#56534D'
const muted = '#8C8A83'
const cream = '#F7F4ED'
const line = '#E5E1D5'
const KEY = 'bearing_lab_approve'

type Choice = { id: string; label: string }
interface Item {
  id: string
  title: string
  where: string
  today?: ReactNode
  proposed: { id: string; label: string; view: ReactNode }[]
  link?: { href: string; label: string }
  keepToday?: boolean
}

const Card = ({ children }: { children: ReactNode }) => (
  <div style={{ background: '#FFFFFF', border: `1px solid ${line}`, borderRadius: 14, padding: '18px 18px', textAlign: 'center' }}>{children}</div>
)
const Meta = ({ children }: { children: ReactNode }) => <p style={{ ...type.meta, margin: 0 }}>{children}</p>
const Body = ({ children }: { children: ReactNode }) => <p style={{ ...type.body, color: soft, margin: 0 }}>{children}</p>
const Header = ({ h, p }: { h: string; p: string }) => (
  <div style={{ padding: '18px 0', textAlign: 'center' }}>
    <h1 style={{ ...type.display2, color: ink, margin: '0 0 10px' }}>{h}</h1>
    <p style={{ ...type.body, color: soft, maxWidth: 380, margin: '0 auto' }}>{p}</p>
  </div>
)
const PracticeRow = ({ word, sub }: { word: string; sub: string }) => (
  <div style={{ textAlign: 'left', padding: '10px 0', borderTop: `1px solid ${line}` }}>
    <div className="font-trait italic font-semibold" style={{ fontSize: 22, color: ink }}>{word}</div>
    <p style={{ ...type.meta, margin: '2px 0 0' }}>{sub}</p>
  </div>
)
const PlainRow = ({ word, sub }: { word: string; sub: string }) => (
  <div style={{ textAlign: 'left', padding: '10px 0', borderTop: `1px solid ${line}` }}>
    <div style={{ ...type.ui, color: ink }}>{word}</div>
    <p style={{ ...type.meta, margin: '2px 0 0' }}>{sub}</p>
  </div>
)

const EX = '/report/example'

const SECTIONS: { id: string; title: string; intro: string; items: Item[] }[] = [
  {
    id: 'A',
    title: 'Paid view: texts still marked [LAB COPY]',
    intro: 'These show in the paid view (NEXT_PUBLIC_REPORT_PAID_V2) and need your OK before that flag goes live. Most are proposed as they are, just without the marker. The links open the example report with the flags on, where you can see each text in place, marker included.',
    items: [
      { id: 'A1', title: 'Note under the overview while traits are still coming', where: 'PaidFirstSection.tsx:222 (only below 30 traits)', link: { href: EX, label: 'Overview' },
        proposed: [{ id: 'as-is', label: 'As it is', view: <Meta>Based on the 12 traits you have so far.</Meta> }] },
      { id: 'A2', title: 'Count under a cluster title', where: 'PaidFirstSection.tsx:236', link: { href: `${EX}?view=social-energy`, label: 'Social energy' },
        proposed: [{ id: 'as-is', label: 'As it is', view: <Meta>6 of your traits</Meta> }] },
      { id: 'A3', title: 'Which traits lean and which sit in the middle', where: 'PaidFirstSection.tsx:240–241', link: { href: `${EX}?view=social-energy`, label: 'Social energy' },
        proposed: [{ id: 'as-is', label: 'As it is', view: <Body>In this group your answers lean most clearly toward Take-charge and Energized. Friendly and Easygoing sit near the middle.</Body> }] },
      { id: 'A4', title: 'Heading of the tension box', where: 'PaidFirstSection.tsx:246', link: { href: `${EX}?view=drive-and-discipline`, label: 'Drive and discipline' },
        proposed: [{ id: 'as-is', label: 'As it is', view: <p style={{ ...type.ui, color: ink, margin: 0 }}>Where two of these pull apart</p> }] },
      { id: 'A5', title: 'Sentence under each trait line in the evidence panel', where: 'evidenceParts.tsx:46', link: { href: `${EX}?view=social-energy`, label: 'open "See what this is based on"' },
        proposed: [{ id: 'as-is', label: 'As it is', view: <Body>This line runs from Easygoing to Take-charge. Your answers put you near Take-charge.</Body> }] },
      { id: 'A6', title: 'First line of the multi-trait evidence panel', where: 'evidenceParts.tsx:73', link: { href: `${EX}?view=social-energy`, label: 'open "See what this is based on"' },
        today: <Body>This is based on 6 of your traits, from your answers.</Body>,
        proposed: [{ id: 'shorter', label: 'Shorter', view: <Body>This comes from 6 of your traits.</Body> }] },
      { id: 'A7', title: 'Second line of the multi-trait evidence panel', where: 'evidenceParts.tsx:74', link: { href: `${EX}?view=social-energy`, label: 'open "See what this is based on"' },
        proposed: [{ id: 'as-is', label: 'As it is', view: <Body>Each trait runs between two ends. Your answers put you near one end or in the middle.</Body> }] },
      { id: 'A8', title: 'First line of a single trait’s evidence panel', where: 'evidenceParts.tsx:95', link: { href: `${EX}?trait=take-charge`, label: 'a trait card' },
        today: <Body>This is based on 4 statements you answered.</Body>,
        proposed: [{ id: 'shorter', label: 'Shorter', view: <Body>This comes from 4 statements you answered.</Body> }] },
      { id: 'A9', title: 'What each group is about (five lines)', where: 'clusters.ts:36–40', link: { href: `${EX}?view=emotional-range`, label: 'any cluster' },
        proposed: [
          { id: 'as-is', label: 'All five as they are', view: <div style={{ display: 'grid', gap: 8, textAlign: 'left' }}>
            <Body>Emotional range: This group is about the harder feelings, like worry, anger and low mood, and how you deal with stress and urges.</Body>
            <Body>Social energy: This group is about your energy around other people: how quickly you warm up, how much company you want, and how full and lively you like your days.</Body>
            <Body>Ideas and experiences: This group is about what draws you in: ideas, art and beauty, your own feelings, new experiences, and how you see old rules and traditions.</Body>
            <Body>Getting along: This group is about how you deal with people: how much you trust them, how plainly you speak, how you handle conflict, and how much their troubles move you.</Body>
            <Body>Drive and discipline: This group is about how you get things done: how sure you feel, how you keep things in order, how you keep your word, and how you push toward goals.</Body>
          </div> },
          { id: 'shorter-ideas', label: 'Same, with a shorter Ideas and experiences line', view: <Body>Ideas and experiences: This group is about what draws you in: ideas, art and beauty, your own feelings, new experiences, and old rules and traditions.</Body> },
        ] },
      { id: 'A10', title: 'How to read a cluster', where: 'clusters.ts:43', link: { href: `${EX}?view=getting-along`, label: 'any cluster' },
        proposed: [{ id: 'as-is', label: 'As it is', view: <Body>Each trait runs between two ends, and neither end is better. Tap a trait to see where your answers put you.</Body> }] },
    ],
  },
  {
    id: 'B',
    title: 'Report header',
    intro: 'The header at the top of /report. Today it is the same in every state. You asked for two options each and no pick from me.',
    items: [
      { id: 'B1', title: 'When all 30 traits are in', where: 'app/report/page.tsx (intro)',
        today: <Header h="Everything found so far." p="All patterns surface here as you explore." />,
        proposed: [
          { id: 'a', label: 'Option A', view: <Header h="All 30 of your traits." p="Here is everything your answers show." /> },
          { id: 'b', label: 'Option B', view: <Header h="Your full picture." p="All 30 traits are mapped. Tap any one to see more." /> },
        ] },
      { id: 'B2', title: 'While traits are still coming in', where: 'app/report/page.tsx (intro)',
        today: <Header h="Everything found so far." p="All patterns surface here as you explore." />,
        proposed: [
          { id: 'a', label: 'Option A', view: <Header h="What we've found so far." p="More traits appear as you answer." /> },
          { id: 'b', label: 'Option B', view: <Header h="Your picture so far." p="12 of 30 traits found. Each few answers can add another." /> },
        ] },
    ],
  },
  {
    id: 'C',
    title: 'Plain names instead of the science names',
    intro: 'Practice pages show the science name of a trait (Anxiety, Self-Discipline). The proposal: show the person’s own trait word from their report, and when there is none, the two ends of the trait in plain words. Nothing here touches a prompt or live generation.',
    items: [
      { id: 'C1', title: 'Practice home, the list of traits you check in on', where: 'practice/page.tsx, PracticeHomeCard.tsx, quarterly page',
        today: <Card><PlainRow word="Anxiety" sub="From your report" /><PlainRow word="Self-Discipline" sub="From your report" /></Card>,
        proposed: [{ id: 'words', label: 'Their own word, with the two ends as the small line', view: <Card><PracticeRow word="Watchful" sub="Between untroubled and watchful" /><PracticeRow word="Steady" sub="Between fluid and disciplined" /></Card> }] },
      { id: 'C2', title: 'Check-in confirmation', where: 'practice/[activationId]/checkin/page.tsx:163',
        today: <Body>Logged as “Calm” for Anxiety today.</Body>,
        proposed: [{ id: 'words', label: 'Their own word', view: <Body>Logged as “Calm” for Watchful today.</Body> }] },
      { id: 'C3', title: 'Manage your practice, the full list', where: 'practice/manage/page.tsx',
        today: <Card><PlainRow word="Anxiety" sub="" /><PlainRow word="Trust" sub="" /><PlainRow word="Values" sub="" /></Card>,
        proposed: [{ id: 'words', label: 'Their own word when they have one, otherwise the two ends', view: <Card><PlainRow word="Watchful" sub="Between untroubled and watchful" /><PlainRow word="Discerning" sub="Between vigilant and trusting" /><PlainRow word="Traditional or progressive" sub="Not in your report yet" /></Card> }] },
      { id: 'C4', title: 'Branch suggestion line (old card and old bar)', where: 'lib/known/branchSuggestion.ts:246',
        today: <Body>Your Assertiveness and Achievement-Striving came through strongly. It&apos;s worth seeing how that shows up in how you work.</Body>,
        proposed: [{ id: 'words', label: 'Trait words (already what the new panel says)', view: <Body>Take-charge and Driven stand out in your answers. It&apos;s worth seeing how that shows up in how you work.</Body> }] },
    ],
  },
  {
    id: 'D',
    title: 'Where "Openness" and the other science names still show',
    intro: 'The example report is fixed. These are the rest.',
    items: [
      { id: 'D1', title: 'Paid trait card on the live /report', where: 'lib/known/traitOrder.ts (DOMAIN_LABELS), live today without any flag',
        today: <Meta>This trait is part of Openness</Meta>,
        proposed: [{ id: 'fix', label: 'One-word fix in the label list', view: <Meta>This trait is part of Ideas and experiences</Meta> }] },
      { id: 'D2', title: 'How it works page', where: 'app/(site)/how-it-works/page.tsx:53',
        today: <Body>The 30 facets are grouped into the five Big Five domains: Neuroticism, Extraversion, Openness, Agreeableness and Conscientiousness, six facets each.</Body>,
        proposed: [
          { id: 'plain', label: 'Our names only', view: <Body>The 30 facets are grouped into five areas: Emotional range, Social energy, Ideas and experiences, Getting along, and Drive and discipline, six facets each.</Body> },
          { id: 'both', label: 'Our names, with the science name once', view: <Body>The 30 facets are grouped into five areas, known in research as the Big Five: Emotional range, Social energy, Ideas and experiences, Getting along, and Drive and discipline, six facets each.</Body> },
        ] },
      { id: 'D3', title: 'Blog topic labels on posts filed under a group name', where: 'BentoGrid, MoreArticlesList, PostSidebar, TopicBrowser, post header',
        today: <Meta>Personality · Openness</Meta>,
        proposed: [{ id: 'map', label: 'Show our name, front matter unchanged', view: <Meta>Personality · Ideas and experiences</Meta> }] },
    ],
  },
]

const PRICING_ID = 'E1'

export default function ApproveBoard() {
  const [choice, setChoice] = useState<Record<string, string>>({})
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [copied, setCopied] = useState(false)
  useEffect(() => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? '{}'); setChoice(s.choice ?? {}); setNotes(s.notes ?? {}) } catch {} }, [])
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify({ choice, notes })) } catch {} }, [choice, notes])

  const all = useMemo(() => SECTIONS.flatMap((s) => s.items), [])
  const options = (it: Item): Choice[] => [
    ...it.proposed.map((p) => ({ id: p.id, label: it.proposed.length === 1 && p.id === 'as-is' ? 'Approve' : `Use: ${p.label}` })),
    ...(it.today ? [{ id: 'today', label: "Keep today's" }] : []),
    { id: 'change', label: 'Change it (add a note)' },
  ]
  const done = all.filter((it) => choice[it.id]).length

  const summary = () => {
    const lines = all.map((it) => {
      const c = choice[it.id]
      const label = c ? options(it).find((o) => o.id === c)?.label ?? c : 'no choice yet'
      const n = notes[it.id]?.trim()
      return `${it.id} ${it.title}: ${label}${n ? `. Note: ${n}` : ''}`
    })
    const p = notes[PRICING_ID]?.trim()
    lines.push(`${PRICING_ID} Rest of the cut-off instruction: ${p || 'not filled in'}`)
    return lines.join('\n')
  }
  const copy = async () => {
    const text = summary()
    try { await navigator.clipboard.writeText(text); setCopied(true) } catch {
      const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); setCopied(true) } catch {} t.remove()
    }
    setTimeout(() => setCopied(false), 2000)
  }

  const btn = (on: boolean): React.CSSProperties => ({ ...type.ui, minHeight: 40, padding: '0 14px', borderRadius: 999, border: `1px solid ${on ? ink : line}`, background: on ? ink : '#FFFFFF', color: on ? cream : ink, cursor: 'pointer' })

  return (
    <main style={{ minHeight: '100vh', background: cream, padding: '28px 16px 120px' }}>
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <h1 style={{ ...type.display2, color: ink, margin: '0 0 8px' }}>Waiting for your OK</h1>
        <p style={{ ...type.body, color: soft, margin: '0 0 6px' }}>Each item shows today&apos;s version and the proposal. Pick one per item, add a note where you want a change, then copy your answers and paste them in the chat.</p>
        <Meta>Your picks stay in this browser. {done} of {all.length} decided.</Meta>

        {SECTIONS.map((s) => (
          <section key={s.id} style={{ marginTop: 40 }}>
            <h2 style={{ ...type.display3, color: ink, margin: '0 0 6px' }}>{s.id}. {s.title}</h2>
            <p style={{ ...type.body, color: soft, margin: '0 0 16px' }}>{s.intro}</p>
            <div style={{ display: 'grid', gap: 16 }}>
              {s.items.map((it) => (
                <article key={it.id} style={{ background: '#FBFAF6', border: `1px solid ${line}`, borderRadius: 16, padding: 18 }}>
                  <h3 style={{ ...type.display4, color: ink, margin: '0 0 2px' }}>{it.id}. {it.title}</h3>
                  <Meta>{it.where}{it.link && <> · see it in place: <a href={it.link.href} target="_blank" rel="noreferrer" style={{ color: ink }}>{it.link.label}</a></>}</Meta>
                  <div style={{ display: 'grid', gap: 12, marginTop: 14 }}>
                    {it.today && (
                      <div>
                        <p style={{ ...type.ui, color: muted, margin: '0 0 6px' }}>Today</p>
                        <div style={{ opacity: 0.75 }}>{it.today}</div>
                      </div>
                    )}
                    {it.proposed.map((p) => (
                      <div key={p.id}>
                        <p style={{ ...type.ui, color: ink, margin: '0 0 6px' }}>{it.today || it.proposed.length > 1 ? `Proposed: ${p.label}` : 'Proposed, without the marker'}</p>
                        {p.view}
                      </div>
                    ))}
                  </div>
                  <div role="radiogroup" aria-label={`Choice for ${it.id}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
                    {options(it).map((o) => (
                      <button key={o.id} type="button" role="radio" aria-checked={choice[it.id] === o.id} onClick={() => setChoice((c) => ({ ...c, [it.id]: o.id }))} style={btn(choice[it.id] === o.id)}>{o.label}</button>
                    ))}
                  </div>
                  {choice[it.id] === 'change' && (
                    <textarea aria-label={`Note for ${it.id}`} value={notes[it.id] ?? ''} onChange={(e) => setNotes((n) => ({ ...n, [it.id]: e.target.value }))} placeholder="What should it say?" rows={2}
                      style={{ ...type.body, width: '100%', marginTop: 10, padding: 10, borderRadius: 10, border: `1px solid ${line}`, background: '#FFFFFF', color: ink, boxSizing: 'border-box' }} />
                  )}
                </article>
              ))}
            </div>
          </section>
        ))}

        <section style={{ marginTop: 40 }}>
          <h2 style={{ ...type.display3, color: ink, margin: '0 0 6px' }}>E. The cut-off instruction</h2>
          <p style={{ ...type.body, color: soft, margin: '0 0 10px' }}>Your note about the closing panel stopped at: &ldquo;Do not include &ldquo;no subscription&rdquo; or any claim about pricing models other than the&rdquo;. How did it end? The new copy makes no pricing claims at all.</p>
          <textarea aria-label="Rest of the cut-off instruction" value={notes[PRICING_ID] ?? ''} onChange={(e) => setNotes((n) => ({ ...n, [PRICING_ID]: e.target.value }))} rows={2} placeholder="…other than the"
            style={{ ...type.body, width: '100%', padding: 10, borderRadius: 10, border: `1px solid ${line}`, background: '#FFFFFF', color: ink, boxSizing: 'border-box' }} />
        </section>
      </div>

      <div style={{ position: 'fixed', left: 0, right: 0, bottom: 0, background: cream, borderTop: `1px solid ${line}`, padding: '12px 16px' }}>
        <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 12, justifyContent: 'space-between' }}>
          <Meta>{done} of {all.length} decided</Meta>
          <button type="button" onClick={copy} style={{ ...btn(true), minHeight: 44 }}>{copied ? 'Copied' : 'Copy my answers'}</button>
        </div>
      </div>
    </main>
  )
}
