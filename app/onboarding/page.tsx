import { buildMetadata } from '@/lib/seo'
import OnboardingClient from './OnboardingClient'

// This page uses client-side state (exit transition, router.push) so it can't
// export metadata directly (Next disallows `metadata` alongside 'use client').
// Split into this thin server wrapper + OnboardingClient.tsx, same pattern as
// the landing and pricing pages.
export const metadata = buildMetadata({
  path: '/onboarding',
  title: 'Before you begin | Bearing',
  description: "There's no wrong way to answer. 120 short statements, a clear picture of how you work. No types, no scores, no label to live up to.",
})

export default function OnboardingPage() {
  return <OnboardingClient />
}
