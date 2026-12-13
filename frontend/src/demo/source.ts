import { isPage, isScan, isAnalysis } from 'virtual:validators'
import { examples, descriptions } from './examples'
import { valid, type Source, type Scan } from '../shared/source'

// Explicit snapshots. Scores are fixtures, never derived by the client.
const earlier: Scan = {
  ...structuredClone(examples.sample),
  scanId: 'demo-f',
  createdAt: '2026-12-03T14:32:00Z',
  score: 35,
}
const latest: Scan = {
  ...structuredClone(examples.clean),
  scanId: 'demo-e',
  createdAt: '2026-12-12T14:32:00Z',
  score: 65,
}
latest.controls[1] = structuredClone(examples.sample.controls[1])
for (const [scan, findingId, resourceRef] of [
  [earlier, 'demo-f4', 'b7c15980'],
  [latest, 'demo-f5', '22cc3012'],
] as const) {
  const summary = 'Console user without MFA'
  scan.controls[2] = {
    ruleId: 'NUV-003',
    status: 'FAIL',
    reasonCode: 'VIOLATION',
    evidenceSummary: 'One password-enabled identity has no MFA device.',
    findings: [{ findingId, resourceRef, severity: 'HIGH', summary, remediationId: 'NUV-003' }],
  }
  descriptions[findingId] = {
    kind: 'IAM user',
    evidence: scan.controls[2].evidenceSummary!,
    action: 'Coordinate MFA enrollment with the user and confirm a recovery path.',
    verify: 'Verify that an active MFA device is associated with this console identity.',
  }
}
const items = [...Object.values(examples), latest, earlier]
const historyIds = [earlier, examples.sample, examples.partial, latest].map((s) => s.scanId)
export const demo: Source = {
  historyIds,
  async compatibility(baselineId, currentId) {
    return {
      baselineId,
      currentId,
      status:
        historyIds.includes(baselineId) && historyIds.includes(currentId) ? 'COMPATIBLE' : 'UNVERIFIED',
    }
  },
  names: Object.fromEntries(
    items.map((s, i) => [
      s.scanId,
      ['Sample audit', 'Partial audit', 'No findings', 'Failed audit', 'Dec 12 audit', 'Dec 3 audit'][i],
    ]),
  ),
  samples: Object.fromEntries(
    Object.entries(descriptions).map(([id, d]) => [id, { ...d, label: d.kind }]),
  ),
  async page() {
    return valid(isPage, { items, nextCursor: null })
  },
  async read(id) {
    return valid(
      isScan,
      items.find((s) => s.scanId === id),
    )
  },
  async explain(_, id) {
    return valid(isAnalysis, { source: 'LOCAL', explanation: descriptions[id]?.action })
  },
}
