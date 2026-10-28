// The trait library, as a map from facet id to its published explainer
// ({ "Assertiveness": "/blog/assertiveness" }), for pages that run in the
// browser and can't read the posts themselves (the practice). Only facets
// with a live post and a public description are listed, the same rule as
// /traits.

import { NextResponse } from 'next/server'
import { getPostsByCategory } from '@/lib/blog/content'
import { isDescribedPublicly } from '@/lib/known/facetReference'

export const revalidate = 3600

export function GET() {
  const map: Record<string, string> = {}
  for (const post of getPostsByCategory('traits')) {
    const facet = post.frontmatter.facetId
    if (facet && isDescribedPublicly(facet)) map[facet] = `/blog/${post.slug}`
  }
  return NextResponse.json(map)
}
