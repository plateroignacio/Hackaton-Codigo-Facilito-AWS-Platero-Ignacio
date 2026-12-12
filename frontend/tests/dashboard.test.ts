import { test, expect } from 'vitest'
import { isScan, isPage, isAnalysis } from 'virtual:validators'
import { examples } from '../src/demo/examples'
import { demo } from '../src/demo/source'
import { findings } from '../src/shared/source'
const signal = new AbortController().signal
test('fixtures and recommendations', async () => {
  const page = await demo.page(null, signal)
  expect(isPage(page)).toBe(true)
  for (const scan of page.items) {
    expect(await demo.read(scan.scanId, signal)).toEqual(scan)
    for (const f of findings(scan))
      expect(isAnalysis(await demo.explain!(scan.scanId, f.findingId, signal))).toBe(true)
  }
  expect(findings(examples.clean)).toHaveLength(0)
})
test('null, zero, duplicate and version', () => {
  const s = structuredClone(examples.sample)
  expect(isScan({ ...s, score: 0 })).toBe(true)
  expect(
    isScan({
      ...examples.clean,
      controls: examples.clean.controls.map((c) => ({ ...c, status: 'NOT_APPLICABLE' })),
      score: null,
      coverage: null,
    }),
  ).toBe(true)
  expect(isScan({ ...s, schemaVersion: 2 })).toBe(false)
  s.controls[1] = s.controls[0]
  expect(isScan(s)).toBe(false)
})
