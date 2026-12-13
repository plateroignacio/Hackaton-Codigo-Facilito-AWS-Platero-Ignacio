import { test, expect, vi } from 'vitest'
import { client } from '../src/private-client/api'
import { examples } from '../src/demo/examples'
const origin = 'https://audit.invalid',
  session = {
    token: 'test',
    expiresAt: Date.now() + 60000,
    scopes: ['scans:read', 'analysis:write', 'scans:write'],
  }
const s = new AbortController().signal,
  scan = examples.sample
test('C03 routes, cursor, scopes, double submission', async () => {
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ items: [scan], nextCursor: 'a+/=' }))
    .mockResolvedValueOnce(Response.json({ items: [], nextCursor: null }))
    .mockResolvedValueOnce(Response.json(scan))
    .mockResolvedValueOnce(Response.json(scan, { status: 201 }))
    .mockResolvedValueOnce(Response.json({ source: 'LOCAL', explanation: 'text' }))
  const api = client(origin, session, vi.fn(), send)
  await api.page((await api.page(null, s)).nextCursor, s)
  await api.read(scan.scanId, s)
  const post = api.create!(s)
  await expect(api.create!(s)).rejects.toMatchObject({ status: 409 })
  await post
  expect((await api.explain!(scan.scanId, 'x', s)).source).toBe('LOCAL')
  expect(
    send.mock.calls.map(([url, o]) => [String(url).slice(origin.length), o?.method, o?.body]),
  ).toEqual([
    ['/v1/scans', 'GET', undefined],
    ['/v1/scans?cursor=a%2B%2F%3D', 'GET', undefined],
    ['/v1/scans/demo-a', 'GET', undefined],
    ['/v1/scans', 'POST', '{}'],
    ['/v1/scans/demo-a/analysis', 'POST', '{"findingId":"x"}'],
  ])
  const denied = client(origin, { ...session, scopes: [] }, vi.fn(), send)
  expect(denied.create).toBeUndefined()
  expect(denied.explain).toBeUndefined()
  await expect(denied.page(null, s)).rejects.toMatchObject({ status: 403 })
  expect(send).toHaveBeenCalledTimes(5)
})
test.each([400, 401, 403, 404, 429, 503, 200])('no retry %i', async (status) => {
  const expired = vi.fn(),
    send = vi.fn(async () => new Response('internal', { status }))
  await expect(client(origin, session, expired, send).create!(s)).rejects.toMatchObject({
    status: status === 200 ? 422 : status,
  })
  expect(expired).toHaveBeenCalledTimes(status === 401 ? 1 : 0)
  expect(send).toHaveBeenCalledTimes(1)
})
test('timeout', async () => {
  const send = vi.fn<typeof fetch>(
    (_, o) => new Promise((_, reject) => o!.signal!.addEventListener('abort', () => reject())),
  )
  await expect(client(origin, session, vi.fn(), send, 5).create!(s)).rejects.toMatchObject({
    status: 408,
  })
  expect(send).toHaveBeenCalledTimes(1)
})
test('compatibility binds both ids and requires read permission', async () => {
  const pair = { baselineId: 'a+b', currentId: 'current', status: 'COMPATIBLE' }
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(pair))
    .mockResolvedValueOnce(Response.json({ ...pair, currentId: 'wrong' }))
  const api = client(origin, session, vi.fn(), send)
  await expect(api.compatibility('a+b', 'current', s)).resolves.toEqual(pair)
  expect(send.mock.calls[0][0]).toBe(origin + '/v1/scans/current/compatibility?baselineId=a%2Bb')
  await expect(api.compatibility('a+b', 'current', s)).rejects.toMatchObject({ status: 422 })
  await expect(
    client(origin, { ...session, scopes: [] }, vi.fn(), send).compatibility('a', 'b', s),
  ).rejects.toMatchObject({ status: 403 })
  expect(send).toHaveBeenCalledTimes(2)
})
test('assisted explanation is a separate explicit request with a closed body', async () => {
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ source: 'BEDROCK', explanation: 'Example' }))
  const api = client(origin, session, vi.fn(), send)
  expect(send).not.toHaveBeenCalled()
  await expect(api.assist!('abc', 'local-id', s)).resolves.toMatchObject({ source: 'BEDROCK' })
  expect(send.mock.calls[0][0]).toBe(origin + '/v1/scans/abc/assistant')
  expect(send.mock.calls[0][1]?.body).toBe('{"findingId":"local-id"}')
  expect(
    client(origin, { ...session, scopes: ['scans:read'] }, vi.fn(), send).assist,
  ).toBeUndefined()
})
test.each([
  { source: 'OTHER', explanation: 'text' },
  { source: 'BEDROCK', explanation: 'x'.repeat(4097) },
  { source: 'LOCAL', explanation: ' ', extra: 'invalid' },
])('reject untrusted assistant response %#', async (json) => {
  const send = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(json))
  await expect(
    client(origin, session, vi.fn(), send).assist!('abc', 'id', s),
  ).rejects.toMatchObject({ status: 422 })
  expect(send).toHaveBeenCalledTimes(1)
})
