import { test, expect, vi } from 'vitest'
import { begin } from '../src/private-client/pkce'
const config = {
  origin: 'https://private.invalid',
  domain: 'fixture.auth.us-east-2.amazoncognito.com',
  clientId: 'testClient',
}
const channel = { name: '' } as BroadcastChannel
const token =
  'x.' +
  Buffer.from(
    JSON.stringify({
      client_id: config.clientId,
      token_use: 'access',
      scope: 'nuvarkis/scans:read nuvarkis/scans:write-extra',
      exp: Math.floor(Date.now() / 1000) + 300,
    }),
  ).toString('base64url') +
  '.y'
const valid = () =>
  Response.json({
    token_type: 'Bearer',
    access_token: token,
    expires_in: 300,
    refresh_token: 'ignored',
  })
function callback(url: string) {
  Object.assign(channel, { name: 'nuvarkis-pkce-' + new URL(url).searchParams.get('state') })
  return {
    origin: config.origin,
    target: channel,
    data: { code: 'fixture', state: new URL(url).searchParams.get('state') },
  }
}
test('PKCE binding, exact scopes, expiry and one-time same-origin exchange', async () => {
  const send = vi.fn<typeof fetch>().mockResolvedValue(valid())
  const flow = await begin(config, send)
  const u = new URL(flow.url)
  expect(u.searchParams.get('code_challenge_method')).toBe('S256')
  expect(u.searchParams.get('nonce')).toMatch(/^[A-Za-z0-9_-]{43}$/)
  const ev = callback(flow.url)
  for (const invalid of [
    { ...ev, origin: 'https://evil.invalid' },
    { ...ev, target: null },
    { ...ev, data: { code: 'x', state: 'other' } },
  ])
    await expect(flow.redeem(invalid, channel)).rejects.toThrow()
  expect(send).not.toHaveBeenCalled()
  const s = await flow.redeem(ev, channel)
  expect(s.scopes).toEqual(['scans:read'])
  expect(s.expiresAt).toBeLessThan(Date.now() + 300000)
  expect(Object.keys(s).sort()).toEqual(['expiresAt', 'scopes', 'token'])
  const [url, init] = send.mock.calls[0]
  expect(url).toBe(config.origin + '/oauth2/token')
  expect(init).toMatchObject({
    redirect: 'error',
    credentials: 'omit',
    cache: 'no-store',
    method: 'POST',
  })
  const v = (init?.body as URLSearchParams).get('code_verifier')!
  expect(flow.url).not.toContain(v)
  expect(
    Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))).toString(
      'base64url',
    ),
  ).toBe(u.searchParams.get('code_challenge'))
  await expect(flow.redeem(ev, channel)).rejects.toThrow()
  expect(send).toHaveBeenCalledTimes(1)
})
test('cancel, expiry, invalid domain and unexpected token are rejected', async () => {
  const send = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ token_type: 'Bearer' }))
  const flow = await begin(config, send)
  flow.cancel()
  await expect(flow.redeem(callback(flow.url), channel)).rejects.toThrow()
  await expect(begin({ ...config, domain: 'evil.invalid' })).rejects.toThrow()
  expect(send).not.toHaveBeenCalled()
  const bad = await begin(config, send)
  await expect(bad.redeem(callback(bad.url), channel)).rejects.toThrow()
  const expired = await begin(config, send)
  vi.useFakeTimers()
  try {
    vi.advanceTimersByTime(181000)
    await expect(expired.redeem(callback(expired.url), channel)).rejects.toThrow()
  } finally {
    vi.useRealTimers()
  }
})
