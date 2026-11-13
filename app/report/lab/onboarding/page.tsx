import { buildMetadata } from '@/lib/seo'

// Round 3 lab: the onboarding options board. Each option at 390 and 1280,
// real renders scaled to fit. Not indexed; nothing here is used by the real page.
export const metadata = buildMetadata({ path: '/report/lab/onboarding', title: 'Onboarding lab | Bearing', description: 'Onboarding lab options board.', noindex: true })

const OPTIONS = [
  { v: 'A', label: 'A. Centred, points in a card' },
  { v: 'B', label: 'B. Left-aligned, points as a list' },
  { v: 'C', label: 'C. What happens next' },
]

function Frame({ v, width, scale }: { v: string; width: number; scale: number }) {
  const height = 1000
  return (
    <div style={{ width: width * scale, height: height * scale, overflow: 'hidden', borderRadius: 12, border: '1px solid #E5E1D5', background: '#FFFFFF', flexShrink: 0 }}>
      <iframe src={`/report/lab/onboarding/frame?v=${v}`} title={`Option ${v} at ${width}`} width={width} height={height}
        style={{ border: 0, transform: `scale(${scale})`, transformOrigin: '0 0' }} />
    </div>
  )
}

export default function OnboardingLabPage() {
  return (
    <div style={{ background: '#EFEBE2', minHeight: '100vh', padding: '32px 24px 80px', fontFamily: 'var(--font-body)' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 36, textAlign: 'center', margin: '0 0 6px' }}>Onboarding lab</h1>
      <p style={{ textAlign: 'center', color: '#6B675F', fontSize: 14, margin: '0 0 32px' }}>Each option at 390 (left) and 1280 (right). Same copy in all three.</p>
      {OPTIONS.map((o) => (
        <section key={o.v} style={{ marginBottom: 48 }}>
          <p style={{ fontSize: 14, color: '#56534D', margin: '0 0 8px' }}>{o.label} · <a href={`/report/lab/onboarding/frame?v=${o.v}`}>open</a></p>
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', overflowX: 'auto' }}>
            <Frame v={o.v} width={390} scale={0.62} />
            <Frame v={o.v} width={1280} scale={0.45} />
          </div>
        </section>
      ))}
    </div>
  )
}
