import { isCompatibility, isScan, isPage, isError, isAnalysis } from 'virtual:validators'
import { valid, Problem, type Source } from '../shared/source'

export interface Session {
  token: string
  scopes: readonly string[]
  expiresAt: number
}
export function client(
  origin: string,
  session: Session,
  expire: () => void,
  transport = fetch,
  timeout?: number,
): Source {
  const url = new URL(origin)
  if (url.origin !== origin || url.protocol !== 'https:') throw new Problem(400)
  const allowed = (scope: string) => session.scopes.includes(scope)
  let creating = false
  async function request<T>(
    scope: string,
    path: string,
    check: (v: unknown) => v is T,
    signal: AbortSignal,
    body?: object,
    status = 200,
  ) {
    if (!allowed(scope)) throw new Problem(403)
    if (session.expiresAt <= Date.now()) {
      expire()
      throw new Problem(401)
    }
    const limit = AbortSignal.timeout(timeout ?? (scope === 'scans:write' ? 30000 : 15000))
    const combined = AbortSignal.any([signal, limit])
    try {
      const res = await transport(origin + '/v1/scans' + path, {
        method: body ? 'POST' : 'GET',
        headers: {
          Authorization: 'Bearer ' + session.token,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: JSON.stringify(body),
        signal: combined,
        redirect: 'error',
        credentials: 'omit',
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
      })
      if (res.status === 401 || session.expiresAt <= Date.now()) {
        expire()
        throw new Problem(401)
      }
      const data: unknown = await res.json().catch(() => null)
      combined.throwIfAborted()
      if (res.status !== status) {
        if (isError(data) && data.code === 'PARTIAL_INVENTORY') throw new Problem(503)
        throw new Problem(res.ok ? 422 : res.status)
      }
      return valid(check, data)
    } catch (e) {
      if (e instanceof Problem) throw e
      throw new Problem(limit.aborted ? 408 : 0)
    }
  }
  function route(id: string) {
    if (!id || id === '.' || id === '..') throw new Problem(400)
    return '/' + encodeURIComponent(id)
  }
  return {
    async compatibility(baselineId, currentId, signal) {
      if (!baselineId || baselineId === currentId) throw new Problem(400)
      const pair = await request(
        'scans:read',
        route(currentId) + '/compatibility?' + new URLSearchParams({ baselineId }),
        isCompatibility,
        signal,
      )
      if (pair.currentId !== currentId || pair.baselineId !== baselineId) throw new Problem(422)
      return pair
    },
    page: (cursor, s) =>
      request(
        'scans:read',
        cursor === null ? '' : '?' + new URLSearchParams({ cursor }),
        isPage,
        s,
      ),
    async read(id, s) {
      const scan = await request('scans:read', route(id), isScan, s)
      if (scan.scanId !== id) throw new Problem(422)
      return scan
    },
    create: allowed('scans:write')
      ? async (s) => {
          if (creating) throw new Problem(409)
          creating = true
          try {
            return await request('scans:write', '', isScan, s, {}, 201)
          } finally {
            creating = false
          }
        }
      : undefined,
    assist: allowed('analysis:write')
      ? async (id, findingId, s) => {
          const result = await request('analysis:write', route(id) + '/assistant', isAnalysis, s, {
            findingId,
          })
          if (!result.explanation.trim() || result.explanation.length > 4096) throw new Problem(422)
          return result
        }
      : undefined,
    explain: allowed('analysis:write')
      ? async (id, findingId, s) => {
          const result = await request('analysis:write', route(id) + '/analysis', isAnalysis, s, {
            findingId,
          })
          if (result.source !== 'LOCAL') throw new Problem(422)
          return result
        }
      : undefined,
  }
}
