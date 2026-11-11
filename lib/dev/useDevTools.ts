'use client'

import { useEffect, useState } from 'react'

/** Dev shortcuts on the assessment pages: development builds only, and only
 *  with ?dev=1 in the URL, so they stay out of the way when reviewing the
 *  design locally. Never true in production. */
export function useDevTools(): boolean {
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (process.env.NODE_ENV === 'development' && new URLSearchParams(window.location.search).get('dev') === '1') setOn(true)
  }, [])
  return on
}
