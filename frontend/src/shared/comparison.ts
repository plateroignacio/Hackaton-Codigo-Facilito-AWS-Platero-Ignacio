import { levels, type Finding, type Scan } from './source'

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

// A v1 timestamp is UTC. Date.parse truncates the fractional seconds emitted by Python.
function byTime(a: Scan, b: Scan) {
  const fraction = (scan: Scan) => scan.createdAt.match(/\.(\d+)Z$/)?.[1].replace(/0+$/, '') ?? ''
  return Date.parse(a.createdAt) - Date.parse(b.createdAt) || byText(fraction(a), fraction(b))
}

export function newestFirst(a: Scan, b: Scan) {
  return byTime(b, a) || byText(b.scanId, a.scanId)
}

const canonical = (values: string[]) => JSON.stringify([...new Set(values)].sort())
const profile = (s: Scan) => canonical(s.controls.map((c) => c.ruleId))
const applicable = (s: Scan) =>
  canonical(s.controls.filter((c) => c.status !== 'NOT_APPLICABLE').map((c) => c.ruleId))
const supported = (s: Scan) =>
  s.schemaVersion === 1 && s.rulesVersion === 'c02-v1' && s.scoreVersion === 'weighted-v1'

export function pairIssue(a: Scan, b: Scan) {
  if (a.scanId === b.scanId || byTime(a, b) >= 0)
    return 'Choose two different audits with the baseline earlier than the current audit.'
  if (!supported(a) || !supported(b) || profile(a) !== profile(b))
    return 'Incompatible audit versions or rule profiles. Choose another pair.'
  if (
    a.scope.region !== b.scope.region ||
    canonical(a.scope.exclusions) !== canonical(b.scope.exclusions)
  )
    return 'The audit scopes differ. Choose another pair.'
  return ''
}

export const changeTypes = ['NEW', 'PERSISTENT', 'RESOLVED', 'UNVERIFIED'] as const
type ChangeType = (typeof changeTypes)[number]
export type Change = {
  ruleId: string
  finding: Finding
  before?: Finding
  after?: Finding
  status: ChangeType
}
type Proof = { baselineId: string; currentId: string; status: string }
export type Comparison = { error: string } | { delta: number | null; changes: Change[]; warning: string }

function measured(scan: Scan) {
  return (
    scan.status === 'COMPLETE' &&
    scan.coverage === 100 &&
    scan.score !== null &&
    !scan.provisional &&
    scan.controls.every(
      (c) =>
        c.status === 'NOT_APPLICABLE' ||
        (c.status === 'PASS' && !!c.evidenceSummary?.trim()) ||
        (c.status === 'FAIL' && c.findings.length > 0),
    )
  )
}

// Only call with validated v1 snapshots from one source and session. The pair's
// proof is bound to the requested IDs. Neither owner nor target can be derived
// from the visible scope.
export function compare(a: Scan, b: Scan, proof: Proof): Comparison {
  const error = pairIssue(a, b)
  if (error) return { error }
  if (proof.baselineId !== a.scanId || proof.currentId !== b.scanId)
    return { error: 'Compatibility response does not match these audits.' }
  if (proof.status !== 'COMPATIBLE')
    return {
      error:
        proof.status === 'INCOMPATIBLE'
          ? 'The audit scopes differ or the reference key changed. Choose another pair.'
          : 'Reference continuity cannot be verified for these audits.',
    }

  // Opaque identifiers can contain arbitrary punctuation. JSON encodes a tuple
  // without delimiter collisions. Reject duplicate or reassigned IDs altogether.
  const identities = new Map<string, string>()
  const entries = new Map<string, { ruleId: string; before?: Finding; after?: Finding }>()
  for (const [scan, side] of [
    [a, 'before'],
    [b, 'after'],
  ] as const) {
    for (const { ruleId, findings } of scan.controls) {
      for (const f of findings) {
        const key = JSON.stringify([ruleId, f.resourceRef, f.findingId])
        const entry = entries.get(key) ?? { ruleId }
        if (entry[side] || (identities.has(f.findingId) && identities.get(f.findingId) !== key))
          return { error: 'Ambiguous finding identifiers. These audits cannot be compared.' }
        identities.set(f.findingId, key)
        entry[side] = f
        entries.set(key, entry)
      }
    }
  }

  const warning =
    a.status === 'FAILED' || b.status === 'FAILED'
      ? 'Audit failed. Missing findings are unverified.'
      : !measured(a) || !measured(b)
        ? 'Incomplete coverage or insufficient evidence. Missing findings are unverified.'
        : applicable(a) !== applicable(b)
          ? 'Applicable controls changed. Missing findings are unverified.'
          : ''
  const changes: Change[] = []
  for (const entry of entries.values()) {
    const { before, after } = entry
    const status = before && after ? 'PERSISTENT' : warning ? 'UNVERIFIED' : after ? 'NEW' : 'RESOLVED'
    changes.push({ ...entry, finding: after ?? before!, status })
  }
  changes.sort(
    (x, y) =>
      levels.indexOf(x.finding.severity) - levels.indexOf(y.finding.severity) ||
      byText(x.ruleId, y.ruleId) ||
      byText(x.finding.resourceRef, y.finding.resourceRef) ||
      byText(x.finding.findingId, y.finding.findingId),
  )
  const delta =
    warning || a.score === null || b.score === null
      ? null
      : (Math.round(b.score * 100) - Math.round(a.score * 100)) / 100
  return { changes, warning, delta }
}
