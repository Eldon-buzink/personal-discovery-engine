// Blob colours as hue, saturation and lightness, the cluster colours, and
// blob gradient stops built from a full colour.
// A plain hue number still means today's blob colour (80% / 62%), so older
// lab boards and the free users' per-trait hues render exactly as before.
//
// Readable palette: dark text (#262420) on every blob centre at WCAG
// contrast 4.6 or more. Simulated (Machado 2009) minimum pairwise CIEDE2000:
// normal 26.5, protan 17.4, deutan 13.3, tritan 17.6; weakest against the
// cream 15.2. (Palette 1 was darker and failed: 1.5 and 2.4 for dark text.)

export type HSL = [number, number, number]

export const CLUSTER_COLOURS: Record<string, HSL> = {
  Neuroticism: [240, 65, 70],
  Extraversion: [30, 45, 74],
  Openness: [80, 65, 60],
  Agreeableness: [190, 55, 62],
  Conscientiousness: [350, 45, 62],
}

export type Colour = number | HSL

export const toHsl = (c: Colour): HSL => (typeof c === 'number' ? [c, 80, 62] : c)
export const colourKey = (c: Colour) => toHsl(c).join('-')

const clamp = (v: number) => Math.max(0, Math.min(100, v))
export const hslCss = ([h, s, l]: HSL, ds = 0, dl = 0) => `hsl(${h},${clamp(s + ds)}%,${clamp(l + dl)}%)`

/** The "active" blob gradient (blobGradientStops in lib/blobs.ts) for any colour; identical to it for [h, 80, 62]. */
export function blobStops(c: Colour): { offset: string; color: string; opacity: number }[] {
  const x = toHsl(c)
  return [
    { offset: '0%', color: hslCss(x), opacity: 1 },
    { offset: '45%', color: hslCss(x, -2, -2), opacity: 0.88 },
    { offset: '75%', color: hslCss(x, -10, 6), opacity: 0.4 },
    { offset: '100%', color: hslCss(x, -20, 18), opacity: 0 },
  ]
}

/** Dark text in the colour's own hue (the centre trait word on a blob). */
export const inkFor = (c: Colour) => `hsl(${toHsl(c)[0]},45%,24%)`

/**
 * Colours for several traits shown together (the review's cluster): each
 * trait takes its group's colour, and a second or third trait from the same
 * group turns its hue a step (22 degrees, alternating sides) and darkens a
 * little, so two traits from one group never look the same.
 */
export function distinctColours(traits: { facet: string; base: HSL }[]): Map<string, HSL> {
  const seen = new Map<string, number>()
  const out = new Map<string, HSL>()
  for (const t of traits) {
    const key = t.base.join('-')
    const n = seen.get(key) ?? 0
    seen.set(key, n + 1)
    const step = Math.ceil(n / 2) * (n % 2 ? 1 : -1)
    out.set(t.facet, [(t.base[0] + 22 * step + 360) % 360, t.base[1], clamp(t.base[2] - 6 * Math.abs(step))])
  }
  return out
}
