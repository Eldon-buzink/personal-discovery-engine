// One check-in screen for the board (?v=current|stacked, ?pick=low|mid|high, ?t=<ms>, ?id=). Lab only.
import CheckInLab from '../CheckInLab'

export default function CheckInViewPage({ searchParams }: { searchParams: { v?: string; pick?: string; t?: string; id?: string } }) {
  const pick = searchParams.pick === 'low' || searchParams.pick === 'mid' || searchParams.pick === 'high' ? searchParams.pick : null
  const t = searchParams.t !== undefined && Number.isFinite(Number(searchParams.t)) ? Number(searchParams.t) : null
  return <CheckInLab v={searchParams.v === 'current' ? 'current' : 'stacked'} pick={pick} t={t} id={searchParams.id ?? null} />
}
