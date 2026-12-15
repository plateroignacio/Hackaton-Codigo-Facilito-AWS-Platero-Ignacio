import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { expect, test, vi } from 'vitest'
import { client } from '../src/private-client/api'
const source = readFileSync('../infrastructure/terraform/modules/hosting/token.js', 'utf8')
const base = {
  method: 'POST',
  uri: '/oauth2/token',
  cookies: {},
  querystring: {},
  headers: {
    host: { value: 'private.invalid' },
    origin: { value: 'https://private.invalid' },
    'content-type': { value: 'application/x-www-form-urlencoded;charset=UTF-8' },
  },
}
test('edge allowlist for same-origin form exchange', () => {
  const handler = runInNewContext(source + ';handler')
  expect(handler({ request: base })).toBe(base)
  for (const patch of [
    { method: 'GET' },
    { uri: '/oauth2/authorize' },
    { cookies: { id: {} } },
    { querystring: { q: {} } },
    { headers: { ...base.headers, authorization: {} } },
    { headers: { ...base.headers, origin: { value: 'https://other.invalid' } } },
  ]) {
    expect(handler({ request: { ...base, ...patch } }).statusCode).toBe(403)
  }
})
test('creation has 30s budget while reads keep 15s', async () => {
  const limit = vi.spyOn(AbortSignal, 'timeout')
  const send = vi.fn<typeof fetch>().mockRejectedValue(Error('fixture'))
  const api = client(
    'https://private.invalid',
    { token: 'fixture', scopes: ['scans:read', 'scans:write'], expiresAt: Date.now() + 60000 },
    vi.fn(),
    send,
  )
  const s = new AbortController().signal
  try {
    await expect(api.create!(s)).rejects.toThrow()
    await expect(api.read('abc', s)).rejects.toThrow()
    expect(limit.mock.calls.map((c) => c[0])).toEqual([30000, 15000])
    expect(send).toHaveBeenCalledTimes(2)
  } finally {
    limit.mockRestore()
  }
})
