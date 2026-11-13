import { buildMetadata } from '@/lib/seo'
import OnboardingOption from './OnboardingOption'

// Round 3 lab: one onboarding option, rendered at the width it's opened at. Not indexed.
export const metadata = buildMetadata({ path: '/report/lab/onboarding/frame', title: 'Onboarding lab | Bearing', description: 'Onboarding lab.', noindex: true })

export default function OnboardingFramePage({ searchParams }: { searchParams: { v?: string } }) {
  return <OnboardingOption v={searchParams.v} />
}
