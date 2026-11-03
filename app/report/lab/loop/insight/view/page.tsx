// One screen of the review-as-insight lab (?s=<view>, ?t=<ms>, ?id=). Lab only.
import { notFound } from 'next/navigation'
import InsightView, { type InsightViewId } from '../InsightViews'

const VIEWS: InsightViewId[] = ['practice', 'week', 'week-energized', 'week-steady', 'month', 'month-energized', 'month-steady', 'month-alert', 'checkin-exp']

export default function InsightViewPage({ searchParams }: { searchParams: { s?: string; t?: string; id?: string } }) {
  const s = searchParams.s as InsightViewId
  if (!VIEWS.includes(s)) notFound()
  const t = searchParams.t !== undefined && Number.isFinite(Number(searchParams.t)) ? Number(searchParams.t) : null
  return <InsightView s={s} t={t} id={searchParams.id ?? null} />
}
