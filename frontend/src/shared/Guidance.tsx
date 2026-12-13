import { useEffect, useRef, useState } from 'react'
import type { Analysis, Source } from './source'
import { guides } from './guides'
import './guidance.css'

interface Props {
  source: Source
  scanId: string
  findingId: string
  ruleId: string
  initial: Analysis
}
export function Guidance({ source, scanId, findingId, ruleId, initial }: Props) {
  const guide = Object.hasOwn(guides, ruleId) ? guides[ruleId] : undefined
  const active = useRef<AbortController | null>(null)
  const [busy, setBusy] = useState(false)
  const [answer, setAnswer] = useState<Analysis>()
  const [failed, setFailed] = useState(false)
  useEffect(() => () => active.current?.abort(), [])
  async function request() {
    if (active.current || !source.assist || answer?.source === 'BEDROCK') return
    const controller = new AbortController()
    active.current = controller
    setBusy(true)
    setFailed(false)
    try {
      const response = await source.assist(scanId, findingId, controller.signal)
      if (!controller.signal.aborted) setAnswer(response)
    } catch {
      if (!controller.signal.aborted) setFailed(true)
    } finally {
      if (!controller.signal.aborted) {
        active.current = null
        setBusy(false)
      }
    }
  }
  if (!guide) return <p>Guidance unavailable for this control.</p>
  const displayed = answer ?? initial
  return (
    <div className="guidance">
      <div role="status" aria-live="polite" aria-atomic="true">
        <small>
          Source: {displayed.source}
          {source.samples ? ' · Simulated' : answer?.source === 'LOCAL' ? ' · Fallback' : ''}
        </small>
        {busy && <p>Preparing explanation…</p>}
        {failed && <p>Explanation unavailable. Local guidance is still available.</p>}
      </div>
      <p>{guide.risk}</p>
      {!source.samples && (
        <p className="explanation" dir="auto">
          <b>{displayed.source} explanation · </b>
          {displayed.explanation}
        </p>
      )}
      {source.assist && !source.samples && (
        <button
          type="button"
          className="create"
          aria-disabled={busy || answer?.source === 'BEDROCK'}
          onClick={request}
        >
          Explain with Bedrock
        </button>
      )}
      <h3>Recommended review</h3>
      <p>{guide.review}</p>
      <p className="caution">{guide.caution} Nothing is executed here.</p>
      <details>
        <summary>CLI · Read-only example</summary>
        <pre>
          <code>{guide.cli}</code>
        </pre>
      </details>
      {guide.terraform && (
        <details>
          <summary>Terraform · Reviewed example</summary>
          <pre>
            <code>{guide.terraform}</code>
          </pre>
        </details>
      )}
      <div className="verify">
        <b>Verify manually</b>
        <p>{guide.verify}</p>
      </div>
      <small>Guidance only. {guide.limits}</small>
    </div>
  )
}
