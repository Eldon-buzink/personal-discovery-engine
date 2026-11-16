import { test } from 'node:test'
import assert from 'node:assert/strict'

const store = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v) } },
})

test('a newer review replaces an older notice, never the other way round', async () => {
  const { saveNotice, readNotice } = await import('./reviewNotice')
  saveNotice('Activity Level', 'Notice the slow days.', '2026-11-08')
  assert.equal(readNotice('Activity Level')?.notice, 'Notice the slow days.')
  saveNotice('Activity Level', 'Older one.', '2026-11-01')
  assert.equal(readNotice('Activity Level')?.notice, 'Notice the slow days.')
  saveNotice('Activity Level', 'Newer one.', '2026-11-15')
  assert.equal(readNotice('Activity Level')?.notice, 'Newer one.')
  assert.equal(readNotice('Assertiveness'), null)
})
