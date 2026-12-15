import { Guidance } from './Guidance'
import { Pages } from './pagination'
import { History } from './History'
import { useEffect, useState, useRef, type CSSProperties } from 'react'
import logo from '../../../design-system/assets/logo.svg'
import { paths, services, labels } from './catalog'
import { Problem, levels, findings, type Analysis, type Source, type Scan } from './source'
import './dashboard.css'

const views = ['Overview', 'Findings', 'Controls', 'History']
const caption = (s: string) => s[0] + s.slice(1).toLowerCase().replace('_', ' ')
const number = (id: string) => Number(id.slice(-1)) - 1
const date = (s: Scan) =>
  new Date(s.createdAt).toLocaleString('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }) + ' UTC'
const reasons = new Set([
  'ACCESS_DENIED',
  'DEADLINE',
  'EMPTY_SCOPE',
  'VERIFIED',
  'VIOLATION',
  'INSUFFICIENT_EVIDENCE',
  'INTERNAL',
  'MISSING_ID',
  'PARTIAL_INVENTORY',
  'SDK',
])
const errors: Record<number, string> = {
  400: 'Invalid request. Reset the audit list.',
  401: 'Session expired. Sign in again.',
  403: 'Permission required.',
  404: 'Audit not found. Return to the list.',
  408: 'Request timed out.',
  422: 'Incompatible audit response.',
  429: 'Too many requests. Please wait before trying again.',
  503: 'Service unavailable. Check audit history.',
}
function message(e: unknown) {
  return (e instanceof Problem && errors[e.status]) || 'Unable to reach the audit service.'
}
function Icon({ name, circle = false }: { name: string; circle?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      {circle && <circle cx="12" cy="12" r="10" />}
      <path d={paths[name]} />
    </svg>
  )
}
function Badge({ source }: { source?: Source }) {
  return (
    <span className="demo">
      {source?.samples ? (
        <>
          <Icon name="demo" />
          <b>DEMO</b> · Synthetic data
        </>
      ) : (
        'Private audit'
      )}
    </span>
  )
}
function Tag({ value }: { value: string }) {
  const level = levels.indexOf(value)
  return (
    <span
      className={level < 0 ? 'tag' : 'severity'}
      style={
        {
          '--tone': 'var(--' + (value === 'NOT_APPLICABLE' ? 'na' : value.toLowerCase()) + ')',
        } as CSSProperties
      }
    >
      {level < 0 ? (
        <Icon name={value} circle />
      ) : (
        <svg aria-hidden="true" viewBox="0 0 20 20">
          {[0, 1, 2, 3].map((i) => (
            <path
              key={i}
              d={'M' + (3 + 5 * i) + ' 17V' + (14 - i * 4)}
              opacity={i < 4 - level ? 1 : 0.22}
            />
          ))}
        </svg>
      )}
      {caption(value)}
    </span>
  )
}
function Service({ i }: { i: number }) {
  return (
    <span className="service">
      <Icon name={services[i]} />
    </span>
  )
}
type Row = ReturnType<typeof findings>[number]
type Action = 'list' | 'read' | 'create'
export function Dashboard({ source, onLogout }: { source?: Source; onLogout?: () => void }) {
  const [view, setView] = useState(0),
    [scan, setScan] = useState<Scan>(),
    [items, setItems] = useState<Scan[]>([])
  const [busy, setBusy] = useState(!!source),
    [error, setError] = useState(''),
    [retry, setRetry] = useState('')
  const pending = useRef<AbortController | null>(null)
  const [query, search] = useState(''),
    [severity, filter] = useState(''),
    [rule, restrict] = useState('')
  const [detail, open] = useState<Row>()
  const pages = useRef(new Pages())
  const [moreBusy, setMoreBusy] = useState(false)
  const [moreError, setMoreError] = useState('')
  const [historyDetail, setHistoryDetail] = useState<{ id: string; row: Row }>()
  async function more() {
    const cursor = pages.current.cursor
    if (!source || !cursor || pending.current) return
    const controller = new AbortController()
    pending.current = controller
    setMoreBusy(true)
    setMoreError('')
    try {
      const page = await source.page(cursor, controller.signal)
      if (!controller.signal.aborted) setItems(pages.current.append(page))
    } catch (e) {
      if (!controller.signal.aborted) setMoreError(message(e))
    } finally {
      if (!controller.signal.aborted) {
        pending.current = null
        setMoreBusy(false)
      }
    }
  }
  function reset() {
    search('')
    filter('')
    restrict('')
  }
  function navigate(i: number, r = '', level = '') {
    setView(i)
    reset()
    restrict(r)
    filter(level)
    document.getElementById('main')?.focus()
    window.scrollTo(0, 0)
  }
  async function load(action: Action, id = '') {
    if (!source || (action === 'create' && pending.current)) return
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    const { signal } = controller
    setMoreBusy(false)
    setMoreError('')
    setBusy(true)
    setError('')
    setScan(undefined)
    open(undefined)
    reset()
    setRetry('')
    if (action === 'list') setItems([])
    try {
      let selection = id
      if (action === 'list') {
        pages.current = new Pages()
        const page = await source.page(null, signal)
        if (signal.aborted) return
        const snapshots = pages.current.append(page)
        setItems(snapshots)
        if (!snapshots.length) return
        selection = snapshots[0].scanId
      }
      const result =
        action === 'create' ? await source.create!(signal) : await source.read(selection, signal)
      if (signal.aborted) return
      if (action === 'create') {
        pages.current = new Pages()
        setItems(pages.current.append({ items: [result], nextCursor: null }))
        // A confirmed POST remains successful even if the history refresh fails.
        try {
          const fresh = await source.page(null, signal)
          if (signal.aborted) return
          setItems(pages.current.append(fresh))
        } catch (e) {
          if (signal.aborted) return
          setMoreError(message(e))
        }
        setView(0)
      }
      setScan(result)
    } catch (e) {
      if (signal.aborted) return
      const uncertain =
        action === 'create' && (!(e instanceof Problem) || ![400, 403, 404, 429].includes(e.status))
      setError(
        message(e) +
          (uncertain ? ' Creation unconfirmed. Check history before starting another audit.' : ''),
      )
      if (action === 'read' && e instanceof Problem && [408, 0, 503].includes(e.status))
        setRetry(id)
    } finally {
      if (!signal.aborted) {
        pending.current = null
        setBusy(false)
      }
    }
  }
  useEffect(() => {
    void load('list')
    return () => pending.current?.abort()
  }, [source])
  useEffect(() => {
    document.title = 'Security ' + views[view] + ' · NUVARKIS'
  }, [view])
  const rows = scan ? findings(scan) : []
  const visible = rows.filter(
    (f) =>
      (!severity || severity === f.severity) &&
      (!rule || rule === f.control.ruleId) &&
      [f.control.ruleId, services[number(f.control.ruleId)], f.summary, f.resourceRef].some((x) =>
        x.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  )
  const empty = (
    <p className="empty">
      {rows.length
        ? 'No matches. Reset filters to show all findings.'
        : scan?.provisional
          ? 'No confirmed findings. Coverage is incomplete.'
          : 'No findings in this audit.'}
    </p>
  )
  const link = (i: number, title: string, r = '') => (
    <a
      className="more"
      href="#main"
      onClick={(e) => {
        e.preventDefault()
        navigate(i, r)
      }}
    >
      {title}
      <Icon name="arrow" />
    </a>
  )
  const controls = scan ? [...scan.controls].sort((a, b) => a.ruleId.localeCompare(b.ruleId)) : []
  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <header>
        <div className="bar">
          <a className="logo" href="#main" onClick={() => navigate(0)}>
            <img src={logo} alt="" />
            <b>NUVARKIS</b>
          </a>
          <nav aria-label="Primary">
            {views.map((v, i) => (
              <a
                key={v}
                href="#main"
                aria-current={view === i ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault()
                  navigate(i)
                }}
              >
                <Icon name={v} />
                {v}
              </a>
            ))}
          </nav>
          <Badge source={source} />
          {onLogout && <button onClick={onLogout}>Sign out</button>}
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <div className="head">
          <div>
            <h1>Security {views[view]}</h1>
            {view !== 3 && scan && (
              <div className="meta">
                <span>
                  <Icon name="region" />
                  {scan.scope.region}
                </span>
                <span>
                  <Icon name="time" />
                  {date(scan)}
                </span>
                <span>{caption(scan.status)}</span>
              </div>
            )}
          </div>
          {view !== 3 && (
            <div className="flex flex-wrap gap-3 actions">
              {!!items.length && (
                <label className="choose">
                  <Icon name="layers" />
                  <select
                    disabled={busy || !!error}
                    aria-label={source?.samples ? 'Synthetic scenario' : 'Select audit'}
                    value={scan?.scanId ?? ''}
                    onChange={(e) => load('read', e.target.value)}
                  >
                    {!scan && <option value="">Select audit</option>}
                    {items.map((s, i) => (
                      <option key={s.scanId} value={s.scanId}>
                        {source?.names?.[s.scanId] ?? '#' + (i + 1) + ' · ' + date(s)}
                      </option>
                    ))}
                  </select>
                  <Icon name="down" />
                </label>
              )}
              {source?.create && (
                <button
                  className="create"
                  disabled={busy || !!error}
                  onClick={() => {
                    if (window.confirm('Start a new audit?')) void load('create')
                  }}
                >
                  New audit
                </button>
              )}
            </div>
          )}
        </div>
        {!source ? (
          <p role="status">Access required. Sign in to view private audits.</p>
        ) : busy ? (
          <p role="status">Loading audit…</p>
        ) : error ? (
          <section>
            <p role="alert">{error}</p>
            <button className="more" onClick={() => load('list')}>
              Check history
            </button>
            {retry && (
              <button className="more" onClick={() => load('read', retry)}>
                Retry audit
              </button>
            )}
          </section>
        ) : view === 3 ? (
          <>
            <History
              items={
                source.historyIds
                  ? items.filter((x) => source.historyIds!.includes(x.scanId))
                  : items
              }
              source={source}
              more={pages.current.cursor !== null}
              loading={moreBusy}
              error={moreError}
              onMore={more}
              onReset={() => load('list')}
              onOpen={(audit, id) => {
                if (id === undefined) {
                  setScan(audit)
                  navigate(0)
                  return
                }
                const row = findings(audit).find((x) => x.findingId === id)
                if (row) setHistoryDetail({ id: audit.scanId, row })
              }}
            />
            {historyDetail && (
              <Detail
                {...historyDetail}
                source={source}
                close={() => setHistoryDetail(undefined)}
              />
            )}
          </>
        ) : !scan ? (
          <p role="status">No audits yet.</p>
        ) : (
          <>
            {scan.provisional && (
              <p className="notice" role="status">
                <Icon name="info" circle />
                {scan.status === 'FAILED'
                  ? 'Audit failed. No controls could be evaluated.'
                  : 'Provisional score. Coverage is incomplete. Check controls marked Unknown or Error.'}
              </p>
            )}
            {view === 0 ? (
              <>
                <Summary scan={scan} rows={rows} choose={(level) => navigate(1, '', level)} />
                <div className="pair">
                  <section>
                    <div className="heading">
                      <h2>Priority findings</h2>
                      {link(1, 'All findings')}
                    </div>
                    {rows.length
                      ? rows.slice(0, 5).map((f) => (
                          <button key={f.findingId} className="item" onClick={() => open(f)}>
                            <Service i={number(f.control.ruleId)} />
                            <span className="label">
                              <b>{f.summary}</b>
                              <small>
                                {f.control.ruleId} · {services[number(f.control.ruleId)]}
                              </small>
                            </span>
                            <Tag value={f.severity} />
                            <Icon name="next" />
                          </button>
                        ))
                      : empty}
                  </section>
                  <section>
                    <div className="heading">
                      <h2>Control results</h2>
                      {link(2, 'All controls')}
                    </div>
                    {controls.map((c) => (
                      <a
                        className="quick"
                        key={c.ruleId}
                        href="#main"
                        onClick={(e) => {
                          e.preventDefault()
                          navigate(2, c.ruleId)
                        }}
                      >
                        <code>{c.ruleId}</code>
                        <b>{labels[number(c.ruleId)]}</b>
                        <Tag value={c.status} />
                      </a>
                    ))}
                  </section>
                </div>
              </>
            ) : view === 2 ? (
              <section className="list">
                <div className="heading">
                  <h2>
                    Audit controls <span className="num">{controls.length}</span>
                  </h2>
                  <span className="quiet">
                    Total evaluated unavailable · Inventories may overlap
                  </span>
                </div>
                {controls.map((c) => (
                  <details key={c.ruleId} open={(rule || 'NUV-004') === c.ruleId}>
                    <summary>
                      <Service i={number(c.ruleId)} />
                      <code>{c.ruleId}</code>
                      <b>
                        {labels[number(c.ruleId)]}
                        {!labels[number(c.ruleId)].includes(services[number(c.ruleId)]) &&
                          ' · ' + services[number(c.ruleId)]}
                      </b>
                      <Tag value={c.status} />
                      <Icon name="down" />
                    </summary>
                    <div className="evidence">
                      <div>
                        <strong>Control evidence</strong>
                        <p>{c.evidenceSummary ?? 'Evidence unavailable'}</p>
                        <code>
                          {reasons.has(c.reasonCode) ? c.reasonCode : 'Reason unavailable'}
                        </code>
                      </div>
                      {!!c.findings.length &&
                        link(1, 'View findings (' + c.findings.length + ')', c.ruleId)}
                    </div>
                  </details>
                ))}
              </section>
            ) : (
              <section className="list">
                <div className="tools">
                  <label>
                    <Icon name="search" />
                    <input
                      type="search"
                      aria-label="Search findings"
                      placeholder="Search findings, controls or resources"
                      value={query}
                      onChange={(e) => search(e.target.value)}
                    />
                  </label>
                  <select
                    aria-label="Filter by severity"
                    value={severity}
                    onChange={(e) => filter(e.target.value)}
                  >
                    <option value="">All severities</option>
                    {levels.map((l) => (
                      <option key={l} value={l}>
                        {caption(l)}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by control"
                    value={rule}
                    onChange={(e) => restrict(e.target.value)}
                  >
                    <option value="">All controls</option>
                    {controls.map((c) => (
                      <option key={c.ruleId}>{c.ruleId}</option>
                    ))}
                  </select>
                  <button
                    className="more"
                    onClick={() => {
                      reset()
                      document.querySelector('input')?.focus()
                    }}
                  >
                    Reset filters
                  </button>
                </div>
                <div className="result" role="status">
                  {visible.length} of {rows.length} findings
                </div>
                <table aria-label="Audit findings">
                  <thead>
                    <tr>
                      <th>Finding</th>
                      <th>Severity</th>
                      <th>Control</th>
                      <th>Resource ref.</th>
                      <th aria-label="Details" />
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((f) => (
                      <tr
                        key={f.findingId}
                        onClick={(e) => {
                          e.currentTarget.querySelector('button')?.focus()
                          open(f)
                        }}
                      >
                        <td>
                          <button className="cell">
                            <Service i={number(f.control.ruleId)} />
                            <span className="label">
                              <b>{f.summary}</b>
                              <small>{services[number(f.control.ruleId)]}</small>
                            </span>
                          </button>
                        </td>
                        <td>
                          <Tag value={f.severity} />
                        </td>
                        <td>
                          <code>{f.control.ruleId}</code>
                        </td>
                        <td>
                          <code>{f.resourceRef}</code>
                        </td>
                        <td>
                          <Icon name="next" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!visible.length && empty}
              </section>
            )}
            {detail && (
              <Detail row={detail} source={source} id={scan.scanId} close={() => open(undefined)} />
            )}
          </>
        )}
      </main>
    </>
  )
}

function Summary({
  scan,
  rows,
  choose,
}: {
  scan: Scan
  rows: Row[]
  choose: (level: string) => void
}) {
  const counts = levels.map((l) => rows.filter((f) => f.severity === l).length)
  const value = scan.score ?? 'No score'
  return (
    <div className="summary">
      <section className="score">
        <h2>Security score</h2>
        <div className="scorebody">
          <div className="gauge">
            <svg viewBox="0 0 220 164" aria-hidden="true">
              {Array.from({ length: 51 }, (_, i) => (
                <path
                  key={i}
                  d={'M110 10v' + (i % 5 ? 14 : 21)}
                  transform={'rotate(' + (i * 4.8 - 120) + ' 110 110)'}
                  stroke={
                    scan.score !== null && i * 2 < scan.score ? 'var(--electric)' : 'var(--border)'
                  }
                />
              ))}
            </svg>
            <div className={'value ' + (String(value).length > 3 ? 'small' : '')}>
              <strong>{value}</strong>
              {scan.score !== null && <span>/ 100</span>}
            </div>
          </div>
          <dl>
            <div>
              <dt>Coverage</dt>
              <dd>{scan.coverage === null ? 'Not available' : scan.coverage + '%'}</dd>
            </div>
            <div>
              <dt>Controls evaluated</dt>
              <dd>{scan.controls.filter((c) => ['PASS', 'FAIL'].includes(c.status)).length} / 6</dd>
            </div>
            <div>
              <dt>Affected references</dt>
              <dd>{new Set(rows.map((r) => r.resourceRef)).size}</dd>
            </div>
          </dl>
        </div>
      </section>
      <section className="dist">
        <h2>Finding severity</h2>
        <div className="total">
          <strong>{rows.length}</strong> confirmed findings
        </div>
        <div className="stack" aria-hidden="true">
          {counts.map(
            (n, i) =>
              n > 0 && (
                <i
                  key={i}
                  style={{ flex: n, background: 'var(--' + levels[i].toLowerCase() + ')' }}
                />
              ),
          )}
        </div>
        <div className="legend">
          {levels.map((l, i) => (
            <a
              key={l}
              href="#main"
              onClick={(e) => {
                e.preventDefault()
                choose(l)
              }}
            >
              <Tag value={l} />
              <b>{counts[i]}</b>
            </a>
          ))}
        </div>
      </section>
    </div>
  )
}

function Detail({
  source,
  id,
  row,
  close,
}: {
  source: Source
  id: string
  row: Row
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [analysis, setAnalysis] = useState<Analysis>(),
    [issue, setIssue] = useState('')
  function dismiss() {
    dialog.current?.close()
    close()
  }
  const sample = source.samples?.[row.findingId]
  useEffect(() => {
    const controller = new AbortController(),
      el = dialog.current!
    el.showModal()
    if (!source.explain) setIssue('Permission required for recommendations.')
    else
      source
        .explain(id, row.findingId, controller.signal)
        .then(setAnalysis)
        .catch((e) => setIssue('Recommendation unavailable. ' + message(e)))
    return () => {
      controller.abort()
      el.close()
    }
  }, [source, row, id])
  return (
    <dialog
      onKeyDown={(e) => {
        if (e.key !== 'Tab') return
        const controls = e.currentTarget.querySelectorAll<HTMLElement>('button, summary')
        const first = controls[0]
        const last = controls[controls.length - 1]
        if (e.target === (e.shiftKey ? first : last)) {
          e.preventDefault()
          const target = e.shiftKey ? last : first
          target.focus()
        }
      }}
      ref={dialog}
      aria-labelledby="detailTitle"
      onCancel={(event) => {
        event.preventDefault()
        dismiss()
      }}
    >
      <div className="dialogbar">
        <Badge source={source} />
        <button className="close" aria-label="Close finding" onClick={dismiss}>
          <Icon name="close" />
        </button>
      </div>
      <div className="inside">
        <div className="kicker">Finding details</div>
        <h2 id="detailTitle">{row.summary}</h2>
        <div className="tags">
          <Tag value={row.severity} />
          <Tag value={row.control.status} />
        </div>
        <dl>
          <div>
            <dt>Control</dt>
            <dd>
              <code>{row.control.ruleId}</code>
            </dd>
          </div>
          <div>
            <dt>Service</dt>
            <dd>{services[number(row.control.ruleId)]}</dd>
          </div>
          <div>
            <dt>Resource</dt>
            <dd>
              {sample && sample.label + ' · '}
              <code>{row.resourceRef}</code>
            </dd>
          </div>
        </dl>
        <h3>
          <Icon name="search" />
          Technical evidence
        </h3>
        <p>{sample?.evidence ?? row.control.evidenceSummary ?? 'Evidence unavailable'}</p>
        <h3>
          <Icon name="Controls" />
          Security guidance
        </h3>
        {analysis ? (
          <Guidance
            key={row.findingId}
            source={source}
            scanId={id}
            findingId={row.findingId}
            ruleId={row.control.ruleId}
            initial={analysis}
          />
        ) : (
          <p role="status">{issue || 'Loading recommendation…'}</p>
        )}
      </div>
    </dialog>
  )
}
