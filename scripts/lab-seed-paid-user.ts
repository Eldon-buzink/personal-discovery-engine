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

  if (process.argv.includes('--history')) await seedHistory(id!, upsert)
}

// --history: four weeks of practice, nothing yet today, so the later practice
// screens have data. Uses the traits the account already follows (their
// open periods are moved back to four weeks ago); with none, the four the
// report suggests for the example person.
const HISTORY_FACETS = ['Assertiveness', 'Activity Level', 'Artistic Interests', 'Emotionality']
const NOTES = ['Spoke up first in the planning meeting.', 'Long day, mostly on my own.', 'Went to the exhibition after work.', 'Felt it more than I showed.']

async function seedHistory(userId: string, upsert: (table: string, rows: unknown[], onConflict: string) => Promise<void>) {
  const get = (path: string) => fetch(`${url}/rest/v1/${path}`, { headers: auth }).then((r) => r.json())
  const started = new Date(); started.setDate(started.getDate() - 27); started.setHours(9, 0, 0, 0)
  let open: { id: string; facet_activation_id: string }[] = await get(`facet_activation_periods?select=id,facet_activation_id&user_id=eq.${userId}&ended_at=is.null`)
  if (open.length === 0) {
    await upsert('facet_activations', HISTORY_FACETS.map((facet_id) => ({ user_id: userId, facet_id, source: 'base_assessment', directional: false })), 'user_id,facet_id')
    const fresh: { id: string }[] = await get(`facet_activations?select=id&user_id=eq.${userId}`)
    const r = await fetch(`${url}/rest/v1/facet_activation_periods`, { method: 'POST', headers: { ...headers, Prefer: 'return=minimal' }, body: JSON.stringify(fresh.map((a) => ({ facet_activation_id: a.id, user_id: userId, started_at: started.toISOString() }))) })
    if (!r.ok) throw new Error(`periods: ${r.status} ${await r.text()}`)
    open = await get(`facet_activation_periods?select=id,facet_activation_id&user_id=eq.${userId}&ended_at=is.null`)
  } else {
    // Move the traits already followed back to four weeks ago.
    const r = await fetch(`${url}/rest/v1/facet_activation_periods?user_id=eq.${userId}&ended_at=is.null`, { method: 'PATCH', headers: { ...headers, Prefer: 'return=minimal' }, body: JSON.stringify({ started_at: started.toISOString() }) })
    if (!r.ok) throw new Error(`periods: ${r.status} ${await r.text()}`)
  }
  const acts: { id: string; facet_id: string }[] = (await get(`facet_activations?select=id,facet_id&user_id=eq.${userId}`))
    .filter((a: { id: string }) => open.some((o) => o.facet_activation_id === a.id))
  const day = (offset: number) => { const d = new Date(started); d.setDate(d.getDate() + offset); return d.toLocaleDateString('en-CA') }
  const options = ['mid', 'high', 'mid', 'low', 'high', 'mid', 'high']
  const rows = acts.flatMap((a, fi) =>
    [0, 1, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19, 21, 22, 24, 25, 26].map((offset, i) => ({
      user_id: userId, facet_activation_id: a.id, check_in_date: day(offset),
      response_option: options[(i + fi) % options.length],
      note: i % 5 === 2 ? NOTES[fi % NOTES.length] : null,
    })))
  await upsert('check_ins', rows, 'facet_activation_id,check_in_date')
  console.log(`History: ${acts.length} traits (${acts.map((a) => a.facet_id).join(', ')}) started ${day(0)}, ${rows.length} check-ins, none today.`)
}

main().catch((e) => { console.error(e.message); process.exit(1) })
