import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { labRoutesEnabled } from '@/lib/lab/labRoutes'

// Demo hub: signs this browser in as the local paid test user in one click,
// then goes to ?next= (a path on this site). Lab only, and only against a
// local Supabase: it refuses any other database, so it can never sign
// anyone in on a real project. The user is created by
// scripts/lab-seed-paid-user.ts.
export const dynamic = 'force-dynamic'

const DEMO_EMAIL = 'paid.example@bearing.test'

function isLocalSupabase(url: string | undefined): boolean {
  if (!url) return false
  try {
    const host = new URL(url).hostname
    return host === '127.0.0.1' || host === 'localhost'
  } catch { return false }
}

export async function GET(request: NextRequest) {
  if (!labRoutesEnabled() || !isLocalSupabase(process.env.NEXT_PUBLIC_SUPABASE_URL)) {
    return new NextResponse('Not found', { status: 404 })
  }
  const { searchParams, origin } = new URL(request.url)
  const nextParam = searchParams.get('next') ?? '/practice'
  const next = nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/practice'

  const response = NextResponse.redirect(new URL(next, origin))
  const cookieStore = cookies()
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() { return cookieStore.getAll() },
      setAll(cookiesToSet) { cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options)) },
    },
  })
  // Already signed in as the demo user: just go. (A second magic link in a
  // short time can't be verified, so don't ask for one.)
  const { data: { user } } = await supabase.auth.getUser()
  if (user?.email === DEMO_EMAIL) return response

  const admin = createAdminClient()
  const { data, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email: DEMO_EMAIL })
  if (error || !data.properties?.hashed_token) {
    return new NextResponse(`Could not sign in the demo user (${error?.message ?? 'no token'}). Run scripts/lab-seed-paid-user.ts first.`, { status: 500 })
  }
  const { error: verifyError } = await supabase.auth.verifyOtp({ type: 'magiclink', token_hash: data.properties.hashed_token })
  if (verifyError) return new NextResponse(`Sign-in failed: ${verifyError.message}`, { status: 500 })
  return response
}
