import { useEffect, useRef, useState } from 'react'
import logo from '../../../design-system/assets/logo.svg'
import { begin } from './pkce'
import type { Session } from './api'
import './access.css'

export function Access({ accept }: { accept: (session: Session, logout: string) => void }) {
  const [status, setStatus] = useState<'start' | 'pending' | 'error'>('start')
  const stop = useRef<() => void>(() => {})
  useEffect(() => () => stop.current(), [])
  async function login() {
    const popup = window.open('about:blank', '_blank', 'popup,width=520,height=720')
    if (!popup) return setStatus('error')
    setStatus('pending')
    const controller = new AbortController()
    let flow: Awaited<ReturnType<typeof begin>> | undefined
    let channel: BroadcastChannel | undefined
    let exchanging = false
    function finish() {
      controller.abort()
      flow?.cancel()
      channel?.close()
      clearTimeout(timeout)
      popup?.close()
    }
    function fail() {
      if (controller.signal.aborted) return
      finish()
      setStatus('error')
    }
    const timeout = window.setTimeout(fail, 180000)
    stop.current = finish
    try {
      const res = await fetch('/auth-config.json', {
        credentials: 'omit',
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
      })
      if (!res.ok) throw Error()
      const config = await res.json()
      if (config.origin !== location.origin) throw Error()
      const current = (flow = await begin(config))
      if (controller.signal.aborted) return current.cancel()
      // Cognito COOP severs the WindowProxy even while the login window is open.
      const receiver = (channel = new BroadcastChannel(current.channelName))
      receiver.addEventListener(
        'message',
        async (event) => {
          if (exchanging || event.origin !== location.origin) return
          exchanging = true
          try {
            const session = await current.redeem(event, receiver)
            if (controller.signal.aborted) return
            finish()
            accept(session, current.logout)
          } catch {
            fail()
          }
        },
        { signal: controller.signal },
      )
      popup.location.replace(current.url)
    } catch {
      fail()
    }
  }
  return (
    <main className="access">
      <div>
        <div className="access-brand">
          <img src={logo} alt="" />
          <b>NUVARKIS</b>
        </div>
        <p className="tagline">Cloud security audits for your AWS environment.</p>
      </div>
      <div className="access-card">
        <span className="access-badge">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="4" y="10" width="16" height="12" rx="3" />
            <path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v3" />
          </svg>
          PRIVATE · Authenticated access
        </span>
        <div role="status">
          <h1>Access required</h1>
        </div>
        <p>Sign in to view private audits. Use your invitation and authenticator app.</p>
        <p role="alert" hidden={status !== 'error'}>
          Sign-in could not be completed. Allow pop-ups and try again.
        </p>
        <button onClick={login} aria-live="polite" disabled={status === 'pending'}>
          {status === 'pending' ? 'Waiting for sign-in…' : 'Sign in with Amazon Cognito'}
        </button>
        <small>
          Opens a secure window. Your session ends when you leave this page. The public demo uses
          sample data only.
        </small>
      </div>
    </main>
  )
}
