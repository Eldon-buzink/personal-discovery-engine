'use client'

/**
 * The day's check-in across every active trait (NEXT_PUBLIC_PRACTICE_DAILY):
 * one screen, one save, instead of opening each trait on its own. Each trait
 * keeps its own question and answers (lib/known/checkInOptions.ts) and its
 * own optional note; storage is still one check_ins row per trait per day
 * (lib/known/dailyCheckIn.ts). Traits left unanswered write nothing. If the
 * day's check-in already happened, the answers load back in to edit.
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
import { type } from '@/lib/design/type'

type Done = { logged: { activationId: string; facetId: string; option: string }[]; unlocks: ReturnType<typeof dailyUnlocks> }

export default function DailyCheckInPage() {
  const router = useRouter()
  const [userId, setUserId] = useState<string | null>(null)
  const [items, setItems] = useState<DailyItem[] | null>(null)
  const [answers, setAnswers] = useState<Map<string, DailyAnswer>>(new Map())
  const [noteOpen, setNoteOpen] = useState<Set<string>>(new Set())
  const [words, setWords] = useState<Map<string, string>>(new Map())
  const [alreadyToday, setAlreadyToday] = useState(false)
  const [isFirst, setIsFirst] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<Done | null>(null)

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
        setAnswers(new Map(todays.map((r) => [r.facet_activation_id, { option: r.response_option, note: r.note ?? '' }])))
        setNoteOpen(new Set(todays.filter((r) => r.note).map((r) => r.facet_activation_id)))
        setAlreadyToday(todays.length > 0)
        setIsFirst(rows.length === 0)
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

  async function save() {
    if (!userId || !items) return
    const today = todayLocalDateString()
    const rows = dailyRows(items, answers, userId, today)
    if (rows.length === 0) return
    setSaving(true); setError(null)
    const { error: e } = await createClient().from('check_ins').upsert(rows, { onConflict: 'facet_activation_id,check_in_date' })
    setSaving(false)
    if (e) { console.error('[DailyCheckIn] save error:', e.message); setError('That did not save. Try again in a moment.'); return }
    setDone({
      logged: rows.map((r) => ({ activationId: r.facet_activation_id, facetId: items.find((i) => i.activationId === r.facet_activation_id)!.facetId, option: r.response_option })),
      unlocks: dailyUnlocks(items, answers, today),
    })
  }

  if (done) {
    return (
      <div className="min-h-screen bg-cream flex flex-col items-center px-6" style={{ paddingTop: 72, paddingBottom: 48 }}>
        <div className="w-full max-w-md flex flex-col items-center text-center">
          <div style={{ width: 40, height: 40, borderRadius: '50%', background: directionalAccent, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 13l4 4L19 7" stroke="#F7F4ED" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
          <h1 className="font-display font-normal text-display-3 text-charcoal" style={{ marginBottom: 14 }}>Checked in</h1>
          <p className="font-sans text-meta text-muted" style={{ margin: '0 0 8px' }}>What you noticed today</p>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, width: '100%', borderTop: '1px solid #E5E1D5' }}>
            {done.logged.map((l) => (
              <li key={l.activationId} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 2px', borderBottom: '1px solid #E5E1D5' }}>
                <span className="font-sans text-meta text-muted">{practiceName(l.facetId, words)}</span>
                <span className="font-sans text-body text-charcoal">{checkInOptionWord(l.facetId, l.option)}</span>
              </li>
            ))}
          </ul>
          {done.unlocks.map((u) => (
            <div key={u.activationId} style={{ marginTop: 18, padding: '14px 16px', borderRadius: 12, background: '#FFFFFF', border: '1px solid #E5E1D5', width: '100%', boxSizing: 'border-box' }}>
              <p className="font-sans text-body text-charcoal-soft" style={{ margin: 0 }}>
                {practiceName(u.facetId, words)}: {formatUnlockMoment(u.moment)}
              </p>
              <Link href={`/practice/${u.activationId}/report`} className="font-sans font-medium text-ui text-charcoal" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, textDecoration: 'underline' }}>
                See your report
              </Link>
            </div>
          ))}
          <Link href="/practice" className="font-sans font-medium" style={{ ...type.ui, display: 'block', width: '100%', boxSizing: 'border-box', marginTop: 28, padding: 15, borderRadius: 10, background: '#262420', color: '#F7F4ED', textAlign: 'center' }}>
            Back to your practice
          </Link>
        </div>
      </div>
    )
  }

  if (!items) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center px-6">
        <p className="font-sans text-meta text-muted">{error ?? 'Loading…'}</p>
      </div>
    )
  }

  const answered = items.filter((i) => answers.get(i.activationId)?.option).length

  return (
    <div className="min-h-screen bg-cream flex flex-col items-center">
      <div className="w-full max-w-md flex flex-col" style={{ minHeight: '100vh' }}>
        <div style={{ padding: '48px 28px 0 28px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Link href="/practice" className="font-sans text-meta text-muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 44 }}>
            ← Your practice
          </Link>
          <h1 className="font-display font-normal text-display-2 text-charcoal">Today&apos;s check-in</h1>
          <p className="font-sans text-body text-charcoal-soft" style={{ marginTop: 4 }}>
            {alreadyToday ? 'You checked in today. Change anything that needs it.' : 'One question for each trait you follow. Answer the ones that fit today.'}
          </p>
          <p className="font-sans text-meta text-muted" style={{ marginTop: 4 }}>
            {isFirst ? practicePurposeCopy(false) : 'This goes into your report as a record of what you noticed. There is no score.'}
          </p>
        </div>

        <div style={{ padding: '8px 28px 0 28px', display: 'flex', flexDirection: 'column' }}>
          {items.map((i, n) => {
            const prompt = getCheckInPrompt(i.facetId)
            const a = answers.get(i.activationId)
            const open = noteOpen.has(i.activationId)
            return (
              <section key={i.activationId} aria-labelledby={`t-${i.activationId}`} style={{ padding: '28px 0', borderTop: n === 0 ? 'none' : '1px solid #E5E1D5' }}>
                <h2 id={`t-${i.activationId}`} className="font-trait italic font-semibold text-charcoal" style={{ fontSize: 26, lineHeight: 1.2, margin: '0 0 6px' }}>
                  {practiceName(i.facetId, words)}
                </h2>
                <p className="font-sans text-body text-charcoal-soft" style={{ margin: '0 0 14px' }}>{prompt.question}</p>
                <CheckInAnswerRows options={prompt.options} selected={a?.option || null} onSelect={(id) => setAnswer(i.activationId, { option: id })} />
                {open ? (
                  <textarea
                    aria-label={`Note for ${practiceName(i.facetId, words)}`}
                    value={a?.note ?? ''}
                    onChange={(e) => setAnswer(i.activationId, { note: e.target.value })}
                    placeholder="A line or two is plenty"
                    className="font-sans text-charcoal"
                    style={{ ...type.body, width: '100%', boxSizing: 'border-box', minHeight: 64, marginTop: 12, padding: '12px 14px', borderRadius: 10, border: '1px solid #DAD3C3', background: '#FFFFFF', resize: 'none' }}
                  />
                ) : (
                  <button type="button" onClick={() => setNoteOpen((s) => new Set(s).add(i.activationId))} className="font-sans text-ui text-muted" style={{ marginTop: 6, minHeight: 44, background: 'none', border: 0, padding: 0, textDecoration: 'underline', cursor: 'pointer' }}>
                    Add a note
                  </button>
                )}
              </section>
            )
          })}
        </div>

        <div style={{ position: 'sticky', bottom: 0, marginTop: 'auto', padding: '16px 28px 28px 28px', display: 'flex', flexDirection: 'column', gap: 8, background: 'linear-gradient(to top, #F7F4ED 75%, rgba(247,244,237,0))' }}>
          {error && <p role="alert" className="font-sans text-meta" style={{ color: '#8a5a3d', margin: 0, textAlign: 'center' }}>{error}</p>}
          <button
            type="button"
            onClick={save}
            disabled={answered === 0 || saving}
            className="font-sans font-medium"
            style={{ ...type.ui, padding: 15, borderRadius: 10, border: 0, background: '#262420', color: '#F7F4ED', opacity: answered === 0 || saving ? 0.5 : 1, cursor: answered === 0 ? 'default' : 'pointer' }}
          >
            {saving ? 'Saving…' : alreadyToday ? 'Save changes' : 'Save check-in'}
          </button>
          <p className="font-sans text-meta text-muted" style={{ margin: 0, textAlign: 'center' }}>
            {answered} of {items.length} answered{answered < items.length ? '. The rest can wait.' : ''}
          </p>
          <Link href="/practice" className="font-sans text-meta text-muted" style={{ display: 'block', textAlign: 'center', padding: 8 }}>
            Skip today
          </Link>
        </div>
      </div>
    </div>
  )
}
