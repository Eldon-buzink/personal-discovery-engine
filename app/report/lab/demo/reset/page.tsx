'use client'

// Demo hub: back to a brand-new visitor. Signs out and clears everything
// this site keeps in the browser, then opens ?next= (default: the landing
// page). Lab only.

import { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function DemoResetPage() {
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get('next') ?? '/'
    const next = raw.startsWith('/') && !raw.startsWith('//') ? raw : '/'
    createClient().auth.signOut().finally(() => {
      try { localStorage.clear(); sessionStorage.clear() } catch {}
      window.location.href = next
    })
  }, [])
  return <main style={{ minHeight: '100vh', background: '#F7F4ED' }} />
}
