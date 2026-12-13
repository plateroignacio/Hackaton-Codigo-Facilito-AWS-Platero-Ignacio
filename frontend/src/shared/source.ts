export const levels = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']
export interface Finding {
  findingId: string
  severity: string
  summary: string
  resourceRef: string
  remediationId: string
}
export interface Control {
  ruleId: string
  status: string
  reasonCode: string
  evidenceSummary?: string
  findings: Finding[]
}
export interface Scan {
  schemaVersion: number
  rulesVersion: string
  scoreVersion: string
  scanId: string
  createdAt: string
  scope: { region: string; exclusions: string[] }
  score: number | null
  coverage: number | null
  provisional: boolean
  status: string
  controls: Control[]
}
export interface Page {
  items: Scan[]
  nextCursor: string | null
}
export interface Analysis {
  explanation: string
  source: string
}
export interface Compatibility {
  baselineId: string
  currentId: string
  status: 'COMPATIBLE' | 'INCOMPATIBLE' | 'UNVERIFIED'
}
export interface Source {
  historyIds?: readonly string[]
  compatibility: (baselineId: string, currentId: string, signal: AbortSignal) => Promise<Compatibility>
  samples?: Record<string, { label: string; evidence?: string; verify?: string }>
  names?: Record<string, string>
  page: (cursor: string | null, signal: AbortSignal) => Promise<Page>
  read: (id: string, signal: AbortSignal) => Promise<Scan>
  create?: (signal: AbortSignal) => Promise<Scan>
  assist?: Source['explain']
  explain?: (id: string, finding: string, signal: AbortSignal) => Promise<Analysis>
}
export class Problem extends Error {
  constructor(public status: number) {
    super('Audit request failed')
  }
}
export function valid<T>(check: (x: unknown) => x is T, value: unknown) {
  if (!check(value)) throw new Problem(422)
  return value
}
export function findings(scan: Scan) {
  return scan.controls
    .flatMap((control) => control.findings.map((f) => ({ ...f, control })))
    .sort(
      (a, b) =>
        levels.indexOf(a.severity) - levels.indexOf(b.severity) ||
        a.control.ruleId.localeCompare(b.control.ruleId) ||
        a.findingId.localeCompare(b.findingId),
    )
}
