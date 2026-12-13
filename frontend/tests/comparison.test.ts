import { expect, test } from 'vitest'
import { examples } from '../src/demo/examples'
import { compare, newestFirst, pairIssue } from '../src/shared/comparison'
import type { Scan } from '../src/shared/source'

function pair() {
  const before: Scan = structuredClone({
    ...examples.sample,
    scanId: 'start',
    createdAt: '2026-12-01T01:00:00Z',
    score: 72.35,
  })
  const after: Scan = structuredClone({
    ...before,
    scanId: 'end',
    createdAt: '2026-12-02T01:00:00Z',
    score: 80,
  })
  return { before, after }
}
const proof = { baselineId: 'start', currentId: 'end', status: 'COMPATIBLE' }
function confirmed(a: Scan, b: Scan) {
  const result = compare(a, b, proof)
  if ('error' in result) throw Error(result.error)
  return result
}

test('compare distinct facts on one resource, preserving identity through severity and text changes', () => {
  const { before, after } = pair()
  const [a, b] = after.controls[1].findings
  after.controls[1].findings = [
    { ...a, findingId: 'C', severity: 'LOW' },
    { ...b, severity: 'CRITICAL', summary: 'Updated description' },
  ]
  after.controls.reverse()
  after.scope.exclusions.reverse()
  after.scope.exclusions.push(...after.scope.exclusions)
  const result = confirmed(before, after)
  expect(result.delta).toBe(7.65)
  expect(result.changes.map((c) => [c.finding.findingId, c.status])).toEqual([
    [b.findingId, 'PERSISTENT'],
    ['demo-f0', 'PERSISTENT'],
    [a.findingId, 'RESOLVED'],
    ['demo-f3', 'PERSISTENT'],
    ['C', 'NEW'],
  ])
  expect(result.changes[0]).toMatchObject({
    before: { severity: 'HIGH' },
    after: { severity: 'CRITICAL' },
  })
  expect(before.controls[1].findings[1].severity).toBe('HIGH')
})
test('zero score is a valid observation, not a missing value', () => {
  const { before, after } = pair()
  after.score = 0
  expect(confirmed(before, after).delta).toBe(-72.35)
  before.score = 0
  expect(confirmed(before, after).delta).toBe(0)
})
test('equal and reversed timestamps or identical IDs cannot be selected', () => {
  const { before, after } = pair()
  expect(pairIssue(after, before)).toBeTruthy()
  expect(pairIssue(before, { ...after, scanId: before.scanId })).toBeTruthy()
  expect(pairIssue(before, { ...after, createdAt: before.createdAt })).toBeTruthy()
})
test('order consistent with UTC down to microseconds, then descending ID', () => {
  const { before, after } = pair()
  after.createdAt = '2026-12-01T01:00:00.000001Z'
  const later = { ...after, scanId: 'a', createdAt: '2026-12-01T01:00:00.000002Z' }
  expect(
    [before, later, after, { ...after, scanId: 'z' }].sort(newestFirst).map((s) => s.scanId),
  ).toEqual(['a', 'z', 'end', 'start'])
  expect(pairIssue(before, after)).toBe('')
  expect(pairIssue(after, { ...later, createdAt: '2026-12-01T01:00:00.0000010Z' })).toBeTruthy()
})
test('changed profile, exclusion set or region blocks comparison even if proof is affirmative', () => {
  const { before, after } = pair()
  for (const change of [
    { scope: { ...after.scope, region: 'other' } },
    { scope: { ...after.scope, exclusions: [] } },
    { rulesVersion: 'other' },
    { scoreVersion: 'other' },
    { schemaVersion: 2 },
    { controls: after.controls.slice(1) },
  ]) {
    expect(compare(before, { ...after, ...change }, proof)).toHaveProperty('error')
  }
  expect(
    compare({ ...before, rulesVersion: 'unknown' }, { ...after, rulesVersion: 'unknown' }, proof),
  ).toHaveProperty('error')
})
test('continuity must be confirmed for the exact pair', () => {
  const { before, after } = pair()
  for (const change of [
    { baselineId: 'wrong' },
    { currentId: 'wrong' },
    { status: 'UNVERIFIED' },
    { status: 'INCOMPATIBLE' },
    { status: 'UNKNOWN' },
  ]) {
    const result = compare(before, after, { ...proof, ...change })
    expect(result).toHaveProperty('error')
    expect(result).not.toHaveProperty('changes')
    expect(result).not.toHaveProperty('delta')
  }
})
test('ambiguous or duplicate identifiers cannot be matched', () => {
  const { before, after } = pair()
  const [a, b] = after.controls[1].findings
  after.controls[1].findings = [a, a]
  expect(compare(before, after, proof)).toHaveProperty('error')
  after.controls[1].findings = [b, { ...a, resourceRef: 'elsewhere' }]
  expect(compare(before, after, proof)).toHaveProperty('error')
})
test.each(['UNKNOWN', 'ERROR'])(
  'missing findings are unverified even when a different control has %s',
  (status) => {
    const { before, after } = pair()
    after.controls[1].findings.pop()
    after.controls[0].status = status
    after.controls[0].reasonCode = 'ACCESS_DENIED'
    after.coverage = 80
    after.status = 'PARTIAL'
    after.provisional = true
    const result = confirmed(before, after)
    expect(result.delta).toBeNull()
    expect(result.changes.filter((c) => c.status === 'PERSISTENT')).toHaveLength(3)
    expect(result.changes.filter((c) => c.status === 'UNVERIFIED')).toHaveLength(1)
  },
)
test('a partial baseline cannot establish a new finding', () => {
  const { before, after } = pair()
  Object.assign(before, structuredClone(examples.partial), {
    scanId: before.scanId,
    createdAt: before.createdAt,
  })
  const result = confirmed(before, after)
  expect(result.delta).toBeNull()
  expect(result.changes.map((c) => c.status).sort()).toEqual([
    'PERSISTENT',
    'PERSISTENT',
    'UNVERIFIED',
    'UNVERIFIED',
  ])
})
test('failed audits have no delta or confirmed resolutions', () => {
  const { before, after } = pair()
  Object.assign(after, structuredClone(examples.failed), {
    scanId: after.scanId,
    createdAt: after.createdAt,
  })
  const result = confirmed(before, after)
  expect(result.delta).toBeNull()
  expect(result.changes.every((c) => c.status === 'UNVERIFIED')).toBe(true)
})
test('changed applicable set or absent evidence blocks definitive conclusions', () => {
  const { before, after } = pair()
  after.controls[1].findings.pop()
  after.controls[0].status = 'NOT_APPLICABLE'
  const altered = confirmed(before, after)
  expect(altered.delta).toBeNull()
  expect(altered.changes.some((c) => c.status === 'RESOLVED')).toBe(false)
  before.controls[0].status = 'NOT_APPLICABLE'
  expect(confirmed(before, after).delta).toBe(7.65)
  after.controls[2].evidenceSummary = ''
  expect(confirmed(before, after).delta).toBeNull()
})
