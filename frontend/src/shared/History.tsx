import { useEffect, useMemo, useState } from 'react'
import { changeTypes, compare, newestFirst, pairIssue, type Change, type Comparison } from './comparison'
import { levels, Problem, type Scan, type Source } from './source'
import './history.css'

interface HistoryProps {
  items: Scan[]
  source: Source
  more: boolean
  loading: boolean
  error: string
  onMore: () => void
  onReset: () => void
  onOpen: (scan: Scan, findingId?: string) => void
}
type Pair = { baseline: Scan; current: Scan }
const caption = (s: string) => s[0] + s.slice(1).toLowerCase()
const day = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', day: 'numeric', month: 'short' })
function date(s: Scan) {
  const time = new Date(s.createdAt)
  return day.format(time) + ', ' + time.getUTCFullYear() + ' · ' + time.toISOString().slice(11, 16)
}

function ScoreChart({ items, join }: { items: Scan[]; join?: Pair }) {
  const data = [...items].reverse()
  const x = (i: number) => (data.length === 1 ? 232 : 58 + (i * 338) / (data.length - 1))
  const y = (score: number) => 160 - score * 1.3
  const sparse = data.length <= 5
  return (
    <section>
      <h2>Score over time</h2>
      <p className="quiet">Score out of 100 · Oldest to newest</p>
      <svg className="history-plot" viewBox="0 0 440 202" role="img" aria-label="Score over time">
        <desc>
          Values, coverage and status for each date appear in the audit history table. Missing scores are
          gaps.
        </desc>
        {[100, 75, 50, 25, 0].map((v) => (
          <g key={v}>
            <text x="0" y={y(v) + 4}>
              {v}
            </text>
            <path className="history-grid" d={'M38 ' + y(v) + 'H430'} />
          </g>
        ))}
        {data.map((scan, i) => {
          const previous = data[i - 1]
          const fullDate = date(scan)
          return (
            <g key={scan.scanId} className={scan.provisional ? 'pending-point' : ''}>
              {scan.score !== null && (
                <>
                  {join &&
                    previous === join.baseline &&
                    scan === join.current &&
                    previous.score !== null && (
                      <line x1={x(i - 1)} y1={y(previous.score)} x2={x(i)} y2={y(scan.score)} />
                    )}
                  <g transform={'translate(' + x(i) + ' ' + y(scan.score) + ')'}>
                    <title>
                      {fullDate} UTC · {scan.score} · {caption(scan.status)}
                    </title>
                    {scan.provisional ? <path d="M0 -7L7 0 0 7 -7 0Z" /> : <circle r="5" />}
                    {sparse && (
                      <text className="history-value" y="-13" textAnchor="middle">
                        {scan.score}
                      </text>
                    )}
                  </g>
                </>
              )}
              {(sparse || i === 0 || i === data.length - 1) && (
                <text x={x(i)} y="193" textAnchor="middle">
                  {day.format(new Date(scan.createdAt))}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      <p className="quiet">
        ○ Complete &nbsp; <span className="history-warning">◇ Provisional</span> &nbsp; Gaps indicate
        missing scores.
      </p>
    </section>
  )
}

function Changes({
  baseline,
  current,
  changes,
  delta,
  warning,
  onOpen,
}: Pair & Extract<Comparison, { changes: Change[] }> & Pick<HistoryProps, 'onOpen'>) {
  const [filter, setFilter] = useState('ALL')
  const visible = changes.filter((c) => filter === 'ALL' || filter === c.status)
  const categories = changeTypes.filter((k) =>
    delta !== null ? k !== 'UNVERIFIED' : k === 'PERSISTENT' || k === 'UNVERIFIED',
  )
  return (
    <>
      {warning && <p className="history-message">{warning} Score change unavailable.</p>}
      {delta !== null && (
        <div className="history-delta">
          <strong className={delta > 0 ? 'positive' : delta < 0 ? 'negative' : ''}>
            {delta > 0 ? '+' : ''}
            {delta}
          </strong>{' '}
          score points
          <span>
            {baseline.score} → {current.score}
          </span>
        </div>
      )}
      <div className="history-counts">
        {categories.map((k) => (
          <div key={k}>
            {caption(k)}
            <b>{changes.filter((c) => c.status === k).length}</b>
          </div>
        ))}
      </div>
      {changes.length > 0 && (
        <details>
          <summary>Review changes</summary>
          <label>
            Filter changes
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="ALL">All changes</option>
              {categories.map((k) => (
                <option key={k} value={k}>
                  {caption(k)}
                </option>
              ))}
            </select>
          </label>
          {!visible.length && <p role="status">No findings with this status.</p>}
          <ul aria-label="Finding changes">
            {visible.map(({ ruleId, before, after, finding, status }) => (
              <li key={finding.findingId}>
                <b>
                  {caption(status)} · {finding.summary}
                </b>
                <small>
                  {ruleId} · {finding.resourceRef} ·{' '}
                  {before && after && before.severity !== after.severity
                    ? caption(before.severity) + ' → '
                    : ''}
                  {caption(finding.severity)}
                </small>
                <div className="history-actions">
                  {before && (
                    <button className="more" onClick={() => onOpen(baseline, before.findingId)}>
                      Baseline evidence
                    </button>
                  )}
                  {after && (
                    <button className="more" onClick={() => onOpen(current, after.findingId)}>
                      Current evidence
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

function PairPanel({ items, source, onOpen }: Pick<HistoryProps, 'items' | 'source' | 'onOpen'>) {
  const [base, setBase] = useState(items.at(-1)!.scanId)
  const [last, setLast] = useState(items[0].scanId)
  const baseline = items.find((s) => s.scanId === base) ?? items.at(-1)!
  const current = items.find((s) => s.scanId === last) ?? items[0]
  const [checked, setChecked] = useState<Pair & { source: Source; result: Comparison }>()
  const issue = pairIssue(baseline, current)
  const [attempt, retry] = useState(0)
  const result =
    checked?.baseline === baseline && checked.current === current && checked.source === source
      ? checked.result
      : undefined
  useEffect(() => {
    if (issue) return
    const controller = new AbortController()
    const finish = (result: Comparison) => {
      if (!controller.signal.aborted) setChecked({ baseline, current, source, result })
    }
    source
      .compatibility(baseline.scanId, current.scanId, controller.signal)
      .then((proof) => finish(compare(baseline, current, proof)))
      .catch((error: unknown) => {
        const detail =
          error instanceof Problem && error.status === 403
            ? 'Permission required.'
            : error instanceof Problem && error.status === 429
              ? 'Please wait before trying again.'
              : 'Reference continuity cannot be verified.'
        finish({ error: 'Comparison unavailable. ' + detail })
      })
    return () => controller.abort()
  }, [baseline, current, source, issue, attempt])

  const sameYear = items[0].createdAt.slice(0, 4) === items.at(-1)!.createdAt.slice(0, 4)
  const choices = items.map((s) => {
    const t = new Date(s.createdAt)
    return sameYear ? day.format(t) + ' · ' + t.toISOString().slice(11, 16) : date(s)
  })
  const unique = new Set(choices).size === choices.length
  const choose = (title: string, selected: Scan, set: (id: string) => void) => (
    <label>
      {title}
      <select
        title={selected.createdAt + ' · ' + selected.scope.region}
        value={selected.scanId}
        onChange={(e) => {
          setChecked(undefined)
          set(e.target.value)
        }}
      >
        {items.map((s, i) => (
          <option key={s.scanId} value={s.scanId}>
            {unique ? '' : '#' + (i + 1) + ' · '}
            {choices[i]}
          </option>
        ))}
      </select>
    </label>
  )
  return (
    <div className="history-panels">
      <ScoreChart
        items={items}
        join={result && 'delta' in result && result.delta !== null ? { baseline, current } : undefined}
      />
      <section>
        <h2>Compare audits</h2>
        <div className="history-dates">
          {choose('Baseline', baseline, setBase)}
          {choose('Current', current, setLast)}
        </div>
        <div aria-live="polite">
          {issue ? (
            <p className="history-message">{issue}</p>
          ) : !result ? (
            <p className="quiet">Checking compatibility…</p>
          ) : 'error' in result ? (
            <>
              <p className="history-message">{result.error}</p>
              <button
                className="more"
                onClick={() => {
                  setChecked(undefined)
                  retry((n) => n + 1)
                }}
              >
                Retry comparison
              </button>
            </>
          ) : (
            <Changes baseline={baseline} current={current} {...result} onOpen={onOpen} />
          )}
        </div>
      </section>
    </div>
  )
}

const columns = ['Date · UTC', 'Status', 'Score', 'Coverage', ...levels.map(caption)]
function AuditList({ items, onOpen }: Pick<HistoryProps, 'items' | 'onOpen'>) {
  return (
    <table aria-label="Audit history">
      <thead>
        <tr>
          {columns.map((h) => (
            <th key={h} scope="col">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {items.map((s, i) => {
          const findings = s.controls.flatMap((c) => c.findings)
          const counts = levels.map((l) =>
            s.status === 'FAILED' ? '—' : findings.filter((f) => f.severity === l).length,
          )
          return (
            <tr key={s.scanId}>
              <td data-label={columns[0]}>
                <button className="more" onClick={() => onOpen(s)} title={s.createdAt}>
                  {date(s)}{' '}
                  <small>
                    #{i + 1} · {s.scope.region}
                  </small>
                </button>
              </td>
              {[
                caption(s.status),
                s.score ?? 'No score',
                s.coverage === null ? 'Not available' : s.coverage + '%',
                ...counts,
              ].map((value, index) => (
                <td key={columns[index + 1]} data-label={columns[index + 1]}>
                  {value}
                </td>
              ))}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export function History({ items, source, more, loading, error, onMore, onReset, onOpen }: HistoryProps) {
  const sorted = useMemo(() => [...items].sort(newestFirst), [items])
  return (
    <div className="history">
      <div role="status">
        {loading && <p className="notice">Loading audit history…</p>}
        {error && (
          <div className="history-message">
            {error}{' '}
            <button className="more" onClick={onReset}>
              Reload history
            </button>
          </div>
        )}
        {!loading && !error && !items.length && (
          <p className="empty">No audits yet. Your first result will appear here.</p>
        )}
        {(more || error) && !!items.length && (
          <p className="notice">Partial history · Only loaded audits are shown.</p>
        )}
      </div>
      {sorted.length === 1 && (
        <div className="history-panels">
          <ScoreChart items={sorted} />
          <section>
            <h2>Compare audits</h2>
            <p className="history-message">A second audit is needed to compare results.</p>
          </section>
        </div>
      )}
      {sorted.length > 1 && <PairPanel items={sorted} source={source} onOpen={onOpen} />}
      {sorted.length > 0 && (
        <section className="history-list">
          <div className="heading">
            <h2>Audit history</h2>
            <span className="quiet">Findings by severity</span>
          </div>
          <AuditList items={sorted} onOpen={onOpen} />
        </section>
      )}
      {more && (
        <button className="more" disabled={loading} onClick={onMore}>
          Load more audits
        </button>
      )}
    </div>
  )
}
