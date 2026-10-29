'use client'

// The 4-week review's status (NEXT_PUBLIC_PRACTICE_DAILY). Finished reviews
// live at /practice/review/month/[n].
import ReviewStatusPage from '@/components/known/practice/ReviewStatusPage'

export default function MonthReviewStatus() {
  return <ReviewStatusPage timing="month" />
}
