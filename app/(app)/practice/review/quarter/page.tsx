'use client'

// The quarter review's status (NEXT_PUBLIC_PRACTICE_DAILY). Once one is
// finished it links to /practice/quarterly.
import ReviewStatusPage from '@/components/known/practice/ReviewStatusPage'

export default function QuarterReviewStatus() {
  return <ReviewStatusPage timing="quarter" />
}
