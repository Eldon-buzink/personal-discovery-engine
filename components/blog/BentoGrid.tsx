import Link from 'next/link'
import GlowCard from './GlowCard'
import { blogAmber, blogCream, blogPeriwinkle, blogRose, blogSerif, blogTeal } from './tokens'
import type { BlogPost } from '@/lib/blog/types'
import { topicLabel } from '@/lib/blog/topicLabel'

// Glow config is fixed per grid position (large / small-1 / small-2), not
// derived from each post's own accentColor — this mirrors the mockup
// exactly, which hand-picks a distinct color per slot regardless of what
// the card's content is, rather than the more data-driven-but-different-
// looking choice of using each post's own accent hue.
const SLOT_GLOWS = {
  large: [
    { color: blogPeriwinkle, size: 220, top: -60, left: -60 },
    { color: blogRose, size: 200, bottom: -70, right: -50 },
  ],
  small1: [{ color: blogAmber, size: 150, top: -40, right: -40 }],
  small2: [{ color: blogTeal, size: 150, bottom: -40, left: -30 }],
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// Explicit numeric grid-column/grid-row placement, not grid-template-areas
// (which needs quoted area-name strings like 'large' 'small1'). This used to
// be required to dodge a real bug — a quote or `>` character inside a plain
// <style>{`...`}</style> JSX child triggered an SSR/CSR hydration mismatch,
// since <style> is an HTML "raw text" element (browsers never decode
// entities inside it) but React's server renderer HTML-escapes the string
// anyway ('  becomes &#x27;) when serializing it as a text child. That's now
// fixed at the source for every <style> tag in the app (dangerouslySetInnerHTML
// instead of a text child skips the escaping step entirely), so this is no
// longer load-bearing — kept as the simpler approach, not a workaround.
const SLOT_PLACEMENT: Record<'large' | 'small1' | 'small2', { gridColumn: string; gridRow: string }> = {
  large: { gridColumn: '1', gridRow: '1 / 3' },
  small1: { gridColumn: '2', gridRow: '1' },
  small2: { gridColumn: '2', gridRow: '2' },
}

function BentoCard({ post, slot }: { post: BlogPost; slot: 'large' | 'small1' | 'small2' }) {
  const isLarge = slot === 'large'
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="bento-card-item"
      style={{ textDecoration: 'none', color: 'inherit', display: 'block', height: '100%', ...SLOT_PLACEMENT[slot] }}
    >
      <GlowCard
        variant="charcoal"
        glows={SLOT_GLOWS[slot]}
        blur={70}
        glowOpacity={0.55}
        borderRadius={20}
        padding="26px"
        style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%', minHeight: isLarge ? 420 : undefined }}
      >
        <div style={{ fontSize: isLarge ? 11.5 : 11, fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', color: '#C9C5BA', marginBottom: 10 }}>
          {capitalize(topicLabel(post.frontmatter.subcategory))}
        </div>
        {isLarge ? (
          <h2 style={{ fontFamily: blogSerif, fontWeight: 500, lineHeight: 1.28, fontSize: 26, marginBottom: 8, color: blogCream }}>{post.frontmatter.title}</h2>
        ) : (
          <h3 style={{ fontFamily: blogSerif, fontWeight: 500, lineHeight: 1.28, fontSize: 18, marginBottom: 8, color: blogCream }}>{post.frontmatter.title}</h3>
        )}
        <p style={{ fontSize: isLarge ? 13.5 : 12.5, color: '#C9C5BA', lineHeight: isLarge ? 1.55 : 1.5, maxWidth: isLarge ? 340 : 280, margin: 0 }}>
          {post.frontmatter.dek}
        </p>
      </GlowCard>
    </Link>
  )
}

export default function BentoGrid({ posts }: { posts: BlogPost[] }) {
  if (posts.length === 0) return null
  const [large, small1, small2] = posts

  return (
    <div
      className="bento-grid"
      style={{
        display: 'grid',
        gridTemplateColumns: small1 || small2 ? '1.4fr 1fr' : '1fr',
        gridTemplateRows: '1fr 1fr',
        gap: 16,
        paddingBottom: 32,
      }}
    >
      <BentoCard post={large} slot="large" />
      {small1 && <BentoCard post={small1} slot="small1" />}
      {small2 && <BentoCard post={small2} slot="small2" />}

      <style dangerouslySetInnerHTML={{ __html: `
        @media (max-width: 860px) {
          .bento-grid { grid-template-columns: 1fr !important; }
          .bento-card-item { grid-column: 1 !important; grid-row: auto !important; }
        }
      ` }} />
    </div>
  )
}
