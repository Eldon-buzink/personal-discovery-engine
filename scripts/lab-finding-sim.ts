// Grid search over finding rules with the seeded simulation (lib/known/findingSim.ts).
//   npx tsx scripts/lab-finding-sim.ts          proposed vs tuned
//   npx tsx scripts/lab-finding-sim.ts --grid   the candidates
// Prints the false-finding rate per review on shuffled data (week, month,
// quarter) and how often a seeded People vs Time alone effect is the headline.

import { FINDING_RULE, NATURAL_PAIRS, PROPOSED_RULE, fisherUpper, type FindingRule } from '../lib/known/findings'
import { detectionRate, falseFindingRate } from '../lib/known/findingSim'

const pct = (x: number) => `${(x * 100).toFixed(1)}%`.padStart(6)
function row(name: string, rule: FindingRule) {
  const f = (['week', 'month', 'quarter'] as const).map((w) => falseFindingRate(rule, w))
  const d = [detectionRate(rule, 'month', 0.8), detectionRate(rule, 'month', 0.6), detectionRate(rule, 'quarter', 0.6)]
  console.log(`${name.padEnd(52)} false ${f.map(pct).join(' ')} | seeded month .8 ${pct(d[0])} month .6 ${pct(d[1])} quarter .6 ${pct(d[2])}`)
}

if (process.argv.includes('--grid')) {
  for (const pairs of [undefined, NATURAL_PAIRS]) for (const halves of [false, true]) for (const maxP of [0.01, 0.005, 0.002]) {
    row(`p ${maxP}${pairs ? ' natural pairs' : ' all pairs'}${halves ? ' + both halves' : ''}`, { minDays: 3, minGap: 0.5, majority: true, maxP, minWeeks: 1, pairs, halves })
  }
} else {
  row('proposed (3 days, 50 pts, majority)', PROPOSED_RULE)
  row('tuned (FINDING_RULE)', FINDING_RULE)
  // Small contrasts: the exact p for "a of nA against b of nB".
  for (const [a, nA, b, nB] of [[5, 6, 1, 5], [5, 6, 0, 5], [6, 7, 1, 6], [7, 8, 1, 7], [8, 9, 1, 8], [8, 10, 1, 9], [10, 12, 2, 11]]) {
    console.log(`  ${a} of ${nA} against ${b} of ${nB}: exact p ${fisherUpper(a, nA, b, nB).toFixed(4)}`)
  }
}
