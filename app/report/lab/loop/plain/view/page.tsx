// One plain-words review screen for the board (?s=<view>, ?t=<ms>, ?id=). Lab only.
import { notFound } from 'next/navigation'
import PlainView from '../PlainViews'

const VIEWS = ['week-1', 'week-2', 'month-1', 'month-2', 'month-none', 'month-excluded'] as const
type ViewId = (typeof VIEWS)[number]

export default function PlainViewPage({ searchParams }: { searchParams: { s?: string; t?: string; id?: string } }) {
  const s = searchParams.s as ViewId
  if (!VIEWS.includes(s)) notFound()
  const t = searchParams.t !== undefined && Number.isFinite(Number(searchParams.t)) ? Number(searchParams.t) : null
  return <PlainView s={s} t={t} id={searchParams.id ?? null} />
}
