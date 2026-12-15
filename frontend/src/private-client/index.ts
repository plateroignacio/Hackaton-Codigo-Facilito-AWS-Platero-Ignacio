import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { Dashboard } from '../shared/Dashboard'
import { client, type Session } from './api'

import { Access } from './Access'

const root = createRoot(document.getElementById('root')!)
let generation = 0,
  timer: number | undefined
function setSession(session: Session | null, logout?: string) {
  const key = ++generation
  clearTimeout(timer)
  const expire = () => {
    if (key === generation) setSession(null)
  }
  const active =
    session?.token && Number.isFinite(session.expiresAt) && session.expiresAt > Date.now()
      ? { ...session, scopes: [...session.scopes] }
      : null
  const source = active ? client(location.origin, active, () => queueMicrotask(expire)) : undefined
  if (active) timer = window.setTimeout(expire, Math.min(active.expiresAt - Date.now(), 2147483647))
  const onLogout = () => {
    setSession(null)
    if (logout) location.replace(logout)
  }
  flushSync(() =>
    root.render(
      source
        ? createElement(Dashboard, { key, source, onLogout })
        : createElement(Access, { key, accept: setSession }),
    ),
  )
}
setSession(null)
window.addEventListener('pagehide', () => setSession(null))
