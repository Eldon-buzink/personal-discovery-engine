'use client'

// The weekly review's status (NEXT_PUBLIC_PRACTICE_DAILY). The finished
// review lives at /practice/review/week/[start].
import ReviewStatusPage from '@/components/known/practice/ReviewStatusPage'

export default function WeeklyReviewStatus() {
  return <ReviewStatusPage timing="week" />
}
