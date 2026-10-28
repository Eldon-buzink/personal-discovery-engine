// Small, calm progress visuals for the practice (NEXT_PUBLIC_PRACTICE_DAILY).
// Deliberately not fill-up bars or scores: the week is seven days with the
// ones you checked in marked; time to a review is a quiet line from start to
// the day it is ready; the trait ladder is three dots. Nothing ever counts
// down from a missed day.

import { addDays, format, isSameDay, startOfDay, startOfISOWeek } from 'date-fns'
import { parseCheckInDate } from '@/lib/known/weekSummary'

const ink = '#262420', line = '#DAD3C3', muted = '#8C8A83'

/** The seven days of this week, checked-in days filled, today ringed. */
export function WeekDays({ checkInDates, now = new Date(), size = 22 }: { checkInDates: string[]; now?: Date; size?: number }) {
  const start = startOfISOWeek(now)
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i))
  const done = new Set(checkInDates.map((d) => startOfDay(parseCheckInDate(d)).getTime()))
  return (
    <div role="img" aria-label={`Checked in on ${days.filter((d) => done.has(d.getTime())).map((d) => format(d, 'EEEE')).join(', ') || 'no days yet'} this week`} style={{ display: 'flex', gap: 6 }}>
      {days.map((d) => {
        const on = done.has(d.getTime())
        const today = isSameDay(d, now)
        return (
          <div key={d.toISOString()} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
            <span style={{ width: size, height: size, borderRadius: '50%', boxSizing: 'border-box', background: on ? ink : 'transparent', border: `1.5px solid ${on ? ink : today ? ink : line}` }} />
            <span style={{ fontSize: 11, lineHeight: 1, color: today ? ink : muted, fontWeight: today ? 600 : 400 }}>{format(d, 'EEEEE')}</span>
          </div>
        )
      })}
    </div>
  )
}

/** A quiet line from the start to the day a review is ready, with today marked. */
export function TimeTrack({ start, end, now = new Date() }: { start: Date; end: Date; now?: Date }) {
  const total = Math.max(1, end.getTime() - start.getTime())
  const at = Math.min(1, Math.max(0, (now.getTime() - start.getTime()) / total))
  return (
    <div aria-hidden="true" style={{ position: 'relative', height: 10, margin: '8px 0 2px' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 4, height: 2, borderRadius: 1, background: line }} />
      <div style={{ position: 'absolute', left: 0, width: `${at * 100}%`, top: 4, height: 2, borderRadius: 1, background: ink }} />
      <span style={{ position: 'absolute', left: `calc(${at * 100}% - 5px)`, top: 0, width: 10, height: 10, borderRadius: '50%', background: ink }} />
      <span style={{ position: 'absolute', right: 0, top: 1, width: 8, height: 8, borderRadius: '50%', border: `1.5px solid ${at >= 1 ? ink : line}`, background: at >= 1 ? ink : '#FFFFFF', boxSizing: 'border-box' }} />
    </div>
  )
}

/** Three dots for the trait's ladder, the current step filled. */
export function StageDots({ step }: { step: 1 | 2 | 3 }) {
  return (
    <span aria-hidden="true" style={{ display: 'inline-flex', gap: 4, verticalAlign: 'middle', marginRight: 8 }}>
      {[1, 2, 3].map((n) => (
        <span key={n} style={{ width: 7, height: 7, borderRadius: '50%', background: n <= step ? ink : line }} />
      ))}
    </span>
  )
}
