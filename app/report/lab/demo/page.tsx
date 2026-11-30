import { buildMetadata } from '@/lib/seo'
import { type } from '@/lib/design/type'

// Demo hub: every screen of the product as a local link, grouped by where
// it sits in the funnel, with one-click states (new visitor, signed-in paid
// user with the example answers). Lab only; nothing links here.
export const metadata = buildMetadata({ path: '/report/lab/demo', title: 'Demo | Bearing', description: 'Local demo links.', noindex: true })

type Item = { label: string; href: string; note?: string }
type Group = { title: string; intro: string; items: Item[] }

const fresh = (next: string) => `/report/lab/demo/reset?next=${encodeURIComponent(next)}`
const paid = (next: string) => `/report/lab/demo/signin?next=${encodeURIComponent(next)}`

const GROUPS: Group[] = [
  {
    title: '1. A new visitor',
    intro: 'Each link first signs out and clears this browser, so you see it the way a first-time visitor does.',
    items: [
      { label: 'Landing page', href: fresh('/') },
      { label: 'Ad landing: quick check on discipline', href: fresh('/start/discipline') },
      { label: 'Ad landing: anxiety', href: fresh('/start/anxiety') },
      { label: 'Ad landing: values', href: fresh('/start/values') },
      { label: 'Quick check intro', href: fresh('/mini-assessment/discipline') },
      { label: 'Onboarding', href: fresh('/onboarding') },
    ],
  },
  {
    title: '2. The assessment',
    intro: 'Starts clean. The shortcut buttons (bottom right) skip ahead: "skip to pattern" shows the first pattern, "add 5th pattern" shows the free-limit screen, "full session" goes to a full report.',
    items: [
      { label: 'Questions, with shortcuts', href: fresh('/assessment?dev=1') },
      { label: 'Questions, as a visitor sees them', href: fresh('/assessment') },
    ],
  },
  {
    title: '3. Branch intros',
    intro: 'The five extra sections. Add ?dev=1 for shortcuts.',
    items: [
      { label: 'Where you do your best work', href: '/assessment/environment' },
      { label: 'What fuels you and what costs you', href: '/assessment/energy' },
      { label: 'How you actually work', href: '/assessment/working-style' },
      { label: 'How you connect with people', href: '/assessment/relationships' },
      { label: 'Where this might lead', href: '/assessment/direction' },
    ],
  },
  {
    title: '4. The report',
    intro: 'The paid report signs you in as the test user and loads the example answers (all 30 traits). For the free report, do the assessment with shortcuts and press "add 5th pattern".',
    items: [
      { label: 'Paid report, signed in', href: paid('/report/lab/seed'), note: 'Then press the button on the next page' },
      { label: 'Example report (public)', href: '/report/example' },
      { label: 'Example report: a cluster', href: '/report/example?view=drive-and-discipline' },
      { label: 'Example report: one trait', href: '/report/example?view=social-energy&trait=take-charge' },
    ],
  },
  {
    title: '5. Practice and reviews',
    intro: 'Signed in as the paid test user, with four weeks of check-ins on four traits.',
    items: [
      { label: 'Practice home', href: paid('/practice') },
      { label: 'Daily check-in', href: paid('/practice/checkin') },
      { label: 'Weekly review', href: paid('/practice/review/week') },
      { label: 'A finished week (new insight review)', href: paid('/practice/review/week/2026-11-02'), note: 'Load the paid report first for trait words' },
      { label: '4-week review', href: paid('/practice/review/month') },
      { label: 'The first 4 weeks (new insight review)', href: paid('/practice/review/month/1') },
      { label: 'Quarter review', href: paid('/practice/review/quarter') },
      { label: 'Choose your traits', href: paid('/practice/manage') },
      { label: 'Account', href: paid('/account') },
    ],
  },
  {
    title: '6. Other pages',
    intro: 'Public pages, as they are.',
    items: [
      { label: 'How it works', href: '/how-it-works' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'Trait library', href: '/traits' },
      { label: 'Practice example', href: '/practice/example' },
      { label: 'About', href: '/about' },
    ],
  },
  {
    title: '7. Design labs',
    intro: 'Options boards from the design rounds. Not part of the product.',
    items: [
      { label: 'Quick check landing, new design: discipline', href: fresh('/report/lab/start/discipline') },
      { label: 'Quick check landing, new design: anxiety', href: fresh('/report/lab/start/anxiety') },
      { label: 'Quick check landing, new design: values', href: fresh('/report/lab/start/values') },
      { label: 'Onboarding options', href: '/report/lab/onboarding' },
      { label: 'Review as insight', href: '/report/lab/loop/insight' },
      { label: 'Review options', href: '/report/lab/review' },
      { label: 'Report options', href: '/report/lab/options' },
      { label: 'Report, one trait at a time (30 traits)', href: '/report/lab/single' },
      { label: 'Report, one trait at a time (5 free traits)', href: '/report/lab/single?n=5' },
    ],
  },
]

export default function DemoHubPage() {
  return (
    <main style={{ background: '#F7F4ED', minHeight: '100vh', padding: '56px 16px 80px' }}>
      <div style={{ maxWidth: 640, margin: '0 auto' }}>
        <h1 style={{ ...type.display2, color: '#262420', margin: '0 0 8px' }}>Bearing demo</h1>
        <p style={{ ...type.body, color: '#56534D', margin: '0 0 8px' }}>
          Every screen, in funnel order. Links in groups 1, 2, 4 and 5 set up the right state first.
        </p>
        <p style={{ ...type.meta, margin: '0 0 40px' }}>
          Local only. Signed-in links use the test user on your local database. <a href={fresh('/report/lab/demo')} style={{ color: 'inherit' }}>Sign out and clear this browser</a>
        </p>
        {GROUPS.map((g) => (
          <section key={g.title} style={{ marginBottom: 36 }}>
            <h2 style={{ ...type.display3, color: '#262420', margin: '0 0 4px' }}>{g.title}</h2>
            <p style={{ ...type.meta, margin: '0 0 12px' }}>{g.intro}</p>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, background: '#FFFFFF', border: '1px solid #E5E1D5', borderRadius: 14 }}>
              {g.items.map((it, i) => (
                <li key={it.href} style={{ borderTop: i ? '1px solid #E5E1D5' : 'none' }}>
                  <a href={it.href} style={{ display: 'flex', justifyContent: 'space-between', gap: 16, padding: '14px 18px', textDecoration: 'none', color: '#262420' }}>
                    <span style={type.ui}>{it.label}</span>
                    {it.note && <span style={{ ...type.meta, textAlign: 'right' }}>{it.note}</span>}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  )
}
