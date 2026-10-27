// Seeds a paid test user with all 30 Ring 1 traits revealed into a LOCAL
// Supabase stack, for trying the real report and practice end to end.
// Refuses to run against anything but a local address.
//
//   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:<port> SUPABASE_SERVICE_ROLE_KEY=<local key> \
//     npx tsx scripts/lab-seed-paid-user.ts paid.example@bearing.test
//
// The report itself reads the answers from the browser (known_session); load
// them with /report/lab/seed on the same origin.

import { EXAMPLE_BANDS } from '../lib/known/exampleReport'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
const email = process.argv[2] ?? 'paid.example@bearing.test'

if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(url)) {
  console.error(`Refusing: ${url || '(no URL)'} is not a local Supabase.`)
  process.exit(1)
}
if (!key) { console.error('Missing SUPABASE_SERVICE_ROLE_KEY.'); process.exit(1) }

const auth = { apikey: key, Authorization: `Bearer ${key}` }
const headers = { ...auth, 'Content-Type': 'application/json' }

async function main() {
  // The auth user (no password: sign in with the magic link from the local inbox).
  let id: string | undefined
  const list = await fetch(`${url}/auth/v1/admin/users?per_page=200`, { headers: auth }).then((r) => r.json())
  id = list.users?.find((u: { email: string }) => u.email === email)?.id
  if (!id) {
    const r = await fetch(`${url}/auth/v1/admin/users`, { method: 'POST', headers, body: JSON.stringify({ email, email_confirm: true }) })
    const j = await r.json()
    if (!r.ok) throw new Error(`create user: ${r.status} ${JSON.stringify(j)}`)
    id = j.id
  }

  const upsert = (table: string, rows: unknown[], onConflict: string) =>
    fetch(`${url}/rest/v1/${table}?on_conflict=${onConflict}`, { method: 'POST', headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows) })
      .then(async (r) => { if (!r.ok) throw new Error(`${table}: ${r.status} ${await r.text()}`) })

  await upsert('users', [{ id, is_paid: true, paid_at: new Date().toISOString() }], 'id')
  const facets = Object.keys(EXAMPLE_BANDS)
  await upsert('user_facet_reveals', facets.map((facet_id) => ({ user_id: id, facet_id })), 'user_id,facet_id')
  console.log(`Seeded ${email}: paid, ${facets.length} traits revealed.`)
}

main().catch((e) => { console.error(e.message); process.exit(1) })
