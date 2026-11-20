import Link from 'next/link'
import { notFound } from 'next/navigation'
import { buildMetadata } from '@/lib/seo'
import SiteFooter from '@/components/known/SiteFooter'
import { MINI_ASSESSMENT_SLUG_TO_FACET, type MiniAssessmentSlug } from '@/lib/known/miniAssessmentScoring'
import { LANDING_ANGLES, type LandingAngle } from '@/lib/known/miniAssessmentLanding'
import StartV3Client from '@/app/start/[facet]/StartV3Client'

// Lab: the /start pages rebuilt on the main landing's structure, with the
// same wordmark header and footer as app/start/layout.tsx. Compare with the
// live /start/{facet}. Gated by the lab layout.
export const metadata = buildMetadata({ path: '/report/lab/start', title: 'Start lab | Bearing', description: 'Lab.', noindex: true })

export default function StartLabPage({ params, searchParams }: { params: { facet: string }; searchParams: { angle?: string } }) {
  const slug = params.facet as MiniAssessmentSlug
  if (!MINI_ASSESSMENT_SLUG_TO_FACET[slug]) notFound()
  const angle: LandingAngle = LANDING_ANGLES.includes(searchParams.angle as LandingAngle) ? (searchParams.angle as LandingAngle) : 'curiosity'
  return (
    <div className="min-h-screen bg-cream">
      <header className="px-6 pt-6 flex justify-center">
        <Link href="/" className="text-charcoal" style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 400, letterSpacing: '-0.02em' }}>
          Bearing
        </Link>
      </header>
      <StartV3Client slug={slug} angle={angle} />
      <SiteFooter />
    </div>
  )
}
