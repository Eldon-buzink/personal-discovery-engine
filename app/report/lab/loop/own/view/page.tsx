// One "Track something else" screen for the board (?s=<view>, ?t=<ms>, ?id=). Lab only.
import { notFound } from 'next/navigation'
import TrackLab from '../TrackLab'
import { TRACK_VIEWS, type TrackViewId } from '../trackData'

export default function TrackViewPage({ searchParams }: { searchParams: { s?: string; t?: string; id?: string } }) {
  const s = searchParams.s as TrackViewId
  if (!TRACK_VIEWS.includes(s)) notFound()
  const t = searchParams.t !== undefined && Number.isFinite(Number(searchParams.t)) ? Number(searchParams.t) : null
  return <TrackLab s={s} t={t} id={searchParams.id ?? null} />
}
