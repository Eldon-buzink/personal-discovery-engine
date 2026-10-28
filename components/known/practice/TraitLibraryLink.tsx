'use client'

// "Read about this trait": a link to the trait's explainer in the trait
// library, shown only when one is published (app/api/trait-library). The map
// is fetched once per page load and shared by every link on the page.

import { useEffect, useState } from 'react'
import Link from 'next/link'

let libraryPromise: Promise<Record<string, string>> | null = null
function loadLibrary(): Promise<Record<string, string>> {
  libraryPromise ??= fetch('/api/trait-library').then((r) => (r.ok ? r.json() : {})).catch(() => ({}))
  return libraryPromise
}

export function useTraitLibrary(): Record<string, string> {
  const [map, setMap] = useState<Record<string, string>>({})
  useEffect(() => { let on = true; loadLibrary().then((m) => { if (on) setMap(m) }); return () => { on = false } }, [])
  return map
}

export default function TraitLibraryLink({ facet, newTab = true, label = 'Read about this trait' }: { facet: string; newTab?: boolean; label?: string }) {
  const href = useTraitLibrary()[facet]
  if (!href) return null
  return (
    <Link
      href={href}
      {...(newTab ? { target: '_blank', rel: 'noopener' } : {})}
      className="font-sans text-meta text-muted"
      style={{ display: 'inline-flex', alignItems: 'center', minHeight: 32, textDecoration: 'underline', textUnderlineOffset: 3 }}
    >
      {label}
    </Link>
  )
}
