// One review loop screen for the board (?s=<view>, ?t=<ms> to pause the motion, ?id= for the board's sizing). Lab only.
import { notFound } from 'next/navigation'
import LoopView from '../LoopViews'
import { VIEWS, type ViewId } from '../scenario'

export default function LoopViewPage({ searchParams }: { searchParams: { s?: string; t?: string; id?: string } }) {
  const s = searchParams.s as ViewId
  if (!VIEWS.includes(s)) notFound()
  const t = searchParams.t !== undefined && Number.isFinite(Number(searchParams.t)) ? Number(searchParams.t) : null
  return <LoopView s={s} t={t} id={searchParams.id ?? null} />
}
