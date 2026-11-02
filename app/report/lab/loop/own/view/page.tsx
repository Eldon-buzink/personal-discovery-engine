// One own-trait screen for the board (?s=<view>, ?starter=, ?from=, ?t=<ms>, ?id=). Lab only.
import { notFound } from 'next/navigation'
import OwnTraitLab from '../OwnTraitLab'
import { OWN_VIEWS, type OwnViewId } from '../ownTrait'

export default function OwnViewPage({ searchParams }: { searchParams: { s?: string; starter?: string; from?: string; t?: string; id?: string } }) {
  const s = searchParams.s as OwnViewId
  if (!OWN_VIEWS.includes(s)) notFound()
  const t = searchParams.t !== undefined && Number.isFinite(Number(searchParams.t)) ? Number(searchParams.t) : null
  return <OwnTraitLab s={s} starter={searchParams.starter ?? null} from={searchParams.from ?? null} t={t} id={searchParams.id ?? null} />
}
