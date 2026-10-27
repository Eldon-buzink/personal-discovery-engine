// The topic shown on a blog post. Posts filed under a trait group keep the
// science name in their front matter ("Openness"); readers see the name the
// report uses ("Ideas and experiences"). Other topics show as written.

import { DOMAIN_LABELS } from '@/lib/known/traitOrder'

export function topicLabel(subcategory: string): string {
  return DOMAIN_LABELS[subcategory] ?? subcategory
}
