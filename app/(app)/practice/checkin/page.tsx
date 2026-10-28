'use client'

/**
 * The day's check-in across every active trait (NEXT_PUBLIC_PRACTICE_DAILY):
 * one trait at a time, in one flow, instead of opening each trait on its
 * own. Each trait keeps its own question and answers
 * (lib/known/checkInOptions.ts) and an optional note. Each answer is saved
 * when you move on, so leaving halfway keeps what is done; storage is still
 * one check_ins row per trait per day (lib/known/dailyCheckIn.ts). Coming
 * back later the same day starts at the first trait not yet answered.
 */

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { activeActivations, fetchPracticeData } from '@/lib/known/practiceData'
import { getCheckInPrompt, checkInOptionWord } from '@/lib/known/checkInOptions'
import { todayLocalDateString } from '@/lib/known/checkInDate'
import { practicePurposeCopy } from '@/lib/known/practicePurpose'
import { formatUnlockMoment } from '@/lib/known/checkInUnlock'
import { practiceName, readReportTraits } from '@/lib/known/practiceLabel'
import { dailyRows, dailyUnlocks, type DailyAnswer, type DailyItem } from '@/lib/known/dailyCheckIn'
import { directionalAccent } from '@/lib/known/practiceTokens'
import { PRACTICE_DAILY } from '@/lib/known/practiceFlags'
import CheckInAnswerRows from '@/components/known/practice/CheckInAnswerRows'
import TraitLibraryLink from '@/components/known/practice/TraitLibraryLink'
import { BlobCluster } from '@/components/known/report/BlobCluster'
import { CLUSTER_COLOURS } from '@/lib/known/blobColour'
import { domainOf } from '@/lib/known/traitOrder'
import { type } from '@/lib/design/type'

type Unlock = ReturnType<typeof dailyUnlocks>[number]

export default function DailyCheckInPage() {
  const router = useRouter()
  const [userId, setUserId] = useState<string | null>(null)
  const [items, setItems] = useState<DailyItem[] | null>(null)
  const [answers, setAnswers] = useState<Map<string, DailyAnswer>>(new Map())
  // What is actually saved for today, per trait (answers can hold an unsaved choice).
  const [saved, setSaved] = useState<Map<string, DailyAnswer>>(new Map())
  const [noteOpen, setNoteOpen] = useState<Set<string>>(new Set())
  const [words, setWords] = useState<Map<string, string>>(new Map())
  const [isFirst, setIsFirst] = useState(false)
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [unlocks, setUnlocks] = useState<Unlock[]>([])
  const [finished, setFinished] = useState(false)

  useEffect(() => {
    if (!PRACTICE_DAILY) { router.replace('/practice'); return }
    setWords(readReportTraits().words)
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) { router.push('/'); return }
      setUserId(user.id)
      try {
        const active = activeActivations(await fetchPracticeData(supabase, user.id))
        if (active.length === 0) { router.push('/practice'); return }
        const { data, error: e } = await supabase
          .from('check_ins')
          .select('facet_activation_id, check_in_date, response_option, note')
          .eq('user_id', user.id)
          .in('facet_activation_id', active.map((a) => a.id))
        if (e) throw new Error(e.message)
        const rows = (data ?? []) as { facet_activation_id: string; check_in_date: string; response_option: string; note: string | null }[]
        const today = todayLocalDateString()
        const loaded: DailyItem[] = active.map((a) => ({
          activationId: a.id,
          facetId: a.facet_id,
          periodStartedAt: a.facet_activation_periods.find((p) => p.ended_at === null)!.started_at,
          checkIns: rows.filter((r) => r.facet_activation_id === a.id).map((r) => ({ check_in_date: r.check_in_date, response_option: r.response_option })),
        }))
        const todays = rows.filter((r) => r.check_in_date === today)
        const todayAnswers = new Map(todays.map((r) => [r.facet_activation_id, { option: r.response_option, note: r.note ?? '' }]))
        setAnswers(todayAnswers)
        setSaved(new Map(todayAnswers))
        setNoteOpen(new Set(todays.filter((r) => r.note).map((r) => r.facet_activation_id)))
        setIsFirst(rows.length === 0)
        // Start at the first trait not answered today; all answered: the first.
        const firstOpen = loaded.findIndex((i) => !todays.some((t) => t.facet_activation_id === i.activationId))
        setStep(firstOpen === -1 ? 0 : firstOpen)
        setItems(loaded)
      } catch (err) {
        console.error('[DailyCheckIn] load error:', err)
        setError('Your check-in could not load. Try again in a moment.')
      }
    })
  }, [router])

  const setAnswer = (id: string, patch: Partial<DailyAnswer>) => setAnswers((prev) => {
    const next = new Map(prev)
    next.set(id, { option: '', note: '', ...prev.get(id), ...patch })
    return next
  })

  // Save this trait's answer (if any), then go on to the next or finish.
  async function next() {
    if (!userId || !items) return
    const item = items[step]
    const today = todayLocalDateString()
    const rows = dailyRows([item], answers, userId, today)
    if (rows.length) {
      setSaving(true); setError(null)
      const found = dailyUnlocks([item], answers, today)
      const { error: e } = await createClient().from('check_ins').upsert(rows, { onConflict: 'facet_activation_id,check_in_date' })
      setSaving(false)
      if (e) { console.error('[DailyCheckIn] save error:', e.message); setError('That did not save. Try again in a moment.'); return }
      setUnlocks((u) => [...u.filter((x) => x.activationId !== item.activationId), ...found])
      setSaved((m) => new Map(m).set(item.activationId, answers.get(item.activationId)!))
      // Today now counts as saved for this trait (going back and forth never unlocks twice).
      setItems((list) => list!.map((i) => i.activationId !== item.activationId || i.checkIns.some((c) => c.check_in_date === today)
        ? i : { ...i, checkIns: [...i.checkIns, { check_in_date: today, response_option: rows[0].response_option }] }))
    }
    if (step + 1 < items.length) setStep(step + 1)
    else setFinished(true)
    window.scrollTo(0, 0)
  }

  // Move on without saving: put back what was saved today, or clear the choice.
  function skip() {
    if (!items) return
    const id = items[step].activationId
    setAnswers((prev) => { const n = new Map(prev); const s = saved.get(id); if (s) n.set(id, s); else n.delete(id); return n })
    if (step + 1 < items.length) setStep(step + 1)
    else setFinished(true)
    window.scrollTo(0, 0)
  }

  if (!items) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center px-6">
        <p className="font-sans text-meta text-muted">{error ?? 'Loading…'}</p>
      </div>
    )
  }

  if (finished) {
    const logged = items.filter((i) => saved.get(i.activationId)?.option)
    return (
      <div className="min-h-screen bg-cream flex flex-col items-center px-6" style={{ paddingTop: 56, paddingBottom: 48 }}>
        <div className="w-full max-w-md flex flex-col items-center text-center">
          <div style={{ width: 40, height: 40, borderRadius: '50%', background: directionalAccent, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 13l4 4L19 7" stroke="#F7F4ED" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
          <h1 className="font-display font-normal text-display-3 text-charcoal" style={{ marginBottom: 14 }}>
            {logged.length ? 'Checked in' : 'Nothing logged today'}
          </h1>
          {logged.length > 0 && (
            <>
              <p className="font-sans text-meta text-muted" style={{ margin: '0 0 8px' }}>What you noticed today</p>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, width: '100%', borderTop: '1px solid #E5E1D5' }}>
                {logged.map((l) => (
                  <li key={l.activationId} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 2px', borderBottom: '1px solid #E5E1D5' }}>
                    <span className="font-sans text-meta text-muted">{practiceName(l.facetId, words)}</span>
                    <span className="font-sans text-body text-charcoal">{checkInOptionWord(l.facetId, saved.get(l.activationId)!.option)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {unlocks.map((u) => (
            <div key={u.activationId} style={{ marginTop: 18, padding: '14px 16px', borderRadius: 12, background: '#FFFFFF', border: '1px solid #E5E1D5', width: '100%', boxSizing: 'border-box' }}>
              <p className="font-sans text-body text-charcoal-soft" style={{ margin: 0 }}>
                {practiceName(u.facetId, words)}: {formatUnlockMoment(u.moment)}
              </p>
            </div>
          ))}
          <Link href="/practice" className="font-sans font-medium" style={{ ...type.ui, display: 'block', width: '100%', boxSizing: 'border-box', marginTop: 28, padding: 15, borderRadius: 10, background: '#262420', color: '#F7F4ED', textAlign: 'center' }}>
            Back to your practice
          </Link>
        </div>
      </div>
    )
  }

  const item = items[step]
  const prompt = getCheckInPrompt(item.facetId)
  const a = answers.get(item.activationId)
  const open = noteOpen.has(item.activationId)
  const last = step === items.length - 1
  const name = practiceName(item.facetId, words)

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center">
      <div className="w-full max-w-md flex flex-col" style={{ padding: '40px 28px 40px 28px' }}>
        {step === 0 ? (
          <Link href="/practice" className="font-sans text-meta text-muted" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>← Your practice</Link>
        ) : (
          <button type="button" onClick={() => { setStep(step - 1); setError(null) }} className="font-sans text-meta text-muted" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, background: 'none', border: 0, padding: 0, cursor: 'pointer', alignSelf: 'flex-start' }}>
            ← Back
          </button>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '10px 0 22px' }}>
          <p className="font-sans text-meta text-muted" style={{ margin: 0 }}>Today&apos;s check-in · {step + 1} of {items.length}</p>
          <div aria-hidden="true" style={{ display: 'flex', gap: 6 }}>
            {items.map((x, n) => (
              <span key={x.activationId} style={{ width: 8, height: 8, borderRadius: '50%', background: n === step ? '#262420' : answers.get(x.activationId)?.option ? '#8C8A83' : '#DAD3C3' }} />
            ))}
          </div>
        </div>

        {/* The trait as its blob from the report, word inside (the heading
            itself stays for screen readers). */}
        <h1 className="sr-only">{name}</h1>
        {/* The cluster's canvas leaves room for blobs around the centre; a
            single blob doesn't need it, so trim the space above and below. */}
        <div aria-hidden="true" style={{ margin: '-36px -28px -52px' }}>
          <BlobCluster key={item.activationId} traits={[{ facet: item.facetId, word: name, strength: 2 }]} hueOf={() => CLUSTER_COLOURS[domainOf(item.facetId) ?? 'Neuroticism']} onSelect={() => {}} labelsInside readability="light" />
        </div>
        <div style={{ textAlign: 'center' }}><TraitLibraryLink facet={item.facetId} /></div>
        <p className="font-sans text-body text-charcoal-soft" style={{ margin: '14px 0 4px' }}>{prompt.question}</p>
        <p className="font-sans text-meta text-muted" style={{ margin: '0 0 16px' }}>
          {isFirst && step === 0 ? practicePurposeCopy(false) : 'This goes into your report as a record of what you noticed. There is no score.'}
        </p>

        <CheckInAnswerRows options={prompt.options} selected={a?.option || null} onSelect={(id) => setAnswer(item.activationId, { option: id })} />

        {open ? (
          <textarea
            aria-label={`Note for ${name}`}
            value={a?.note ?? ''}
            onChange={(e) => setAnswer(item.activationId, { note: e.target.value })}
            placeholder="A line or two is plenty"
            className="font-sans text-charcoal"
            style={{ ...type.body, width: '100%', boxSizing: 'border-box', minHeight: 64, marginTop: 12, padding: '12px 14px', borderRadius: 10, border: '1px solid #DAD3C3', background: '#FFFFFF', resize: 'none' }}
          />
        ) : (
          <button type="button" onClick={() => setNoteOpen((s) => new Set(s).add(item.activationId))} className="font-sans text-ui text-muted" style={{ marginTop: 6, minHeight: 44, background: 'none', border: 0, padding: 0, textDecoration: 'underline', cursor: 'pointer', alignSelf: 'flex-start' }}>
            Add a note
          </button>
        )}

        {error && <p role="alert" className="font-sans text-meta" style={{ color: '#8a5a3d', margin: '12px 0 0' }}>{error}</p>}
        <button
          type="button"
          onClick={next}
          disabled={!a?.option || saving}
          className="font-sans font-medium"
          style={{ ...type.ui, marginTop: 20, padding: 15, borderRadius: 10, border: 0, background: '#262420', color: '#F7F4ED', opacity: !a?.option || saving ? 0.5 : 1, cursor: a?.option ? 'pointer' : 'default' }}
        >
          {saving ? 'Saving…' : last ? 'Finish' : 'Next'}
        </button>
        <button type="button" onClick={skip} className="font-sans text-meta text-muted" style={{ minHeight: 44, marginTop: 4, background: 'none', border: 0, cursor: 'pointer' }}>
          {last ? 'Skip this one and finish' : 'Skip this one'}
        </button>
      </div>
    </div>
  )
}
