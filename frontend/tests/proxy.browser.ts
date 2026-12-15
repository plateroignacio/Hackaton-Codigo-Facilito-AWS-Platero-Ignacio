import { test, expect } from '@playwright/test'
import { build } from 'esbuild'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

// Isolated protocol harness. No UI, DNS, OAuth server or account.
test('browser PKCE exchange satisfies the edge policy and contains no cookies', async ({
  page,
}) => {
  const edge = runInNewContext(
    readFileSync('../infrastructure/terraform/modules/hosting/token.js', 'utf8') + ';handler',
  )
  const script = await build({
    entryPoints: ['src/private-client/pkce.ts'],
    write: false,
    bundle: true,
    format: 'iife',
    globalName: 'protocol',
  })
  const origin = 'https://private.invalid'
  const requests: string[] = []
  await page.route('**/*', async (r) => {
    const request = r.request(),
      url = new URL(request.url())
    requests.push(request.url())
    if (url.origin !== origin) return r.abort()
    if (url.pathname === '/')
      return r.fulfill({
        contentType: 'text/html',
        body: '<!doctype html><script src="/test.js"></script>',
        headers: {
          'Content-Security-Policy': "default-src 'self'; connect-src 'self'",
          'Referrer-Policy': 'no-referrer',
        },
      })
    if (url.pathname === '/test.js')
      return r.fulfill({ contentType: 'application/javascript', body: script.outputFiles[0].text })
    if (url.pathname !== '/oauth2/token') return r.abort()
    const headers = Object.fromEntries(
      Object.entries(await request.allHeaders()).map(([k, v]) => [k, { value: v }]),
    )
    headers.host = { value: url.host }
    const edgeRequest = {
      uri: url.pathname,
      method: request.method(),
      querystring: {},
      cookies: {},
      headers,
    }
    expect(edge({ request: edgeRequest })).toBe(edgeRequest)
    const form = new URLSearchParams(request.postData()!)
    expect(form.get('redirect_uri')).toBe(origin + '/callback.html')
    expect(form.get('grant_type')).toBe('authorization_code')
    const token =
      'x.' +
      Buffer.from(
        JSON.stringify({
          token_use: 'access',
          client_id: 'fixture',
          scope: 'nuvarkis/scans:read',
          exp: Math.floor(Date.now() / 1000) + 300,
        }),
      ).toString('base64url') +
      '.x'
    return r.fulfill({ json: { access_token: token, token_type: 'Bearer', expires_in: 300 } })
  })
  await page.goto(origin)
  const scopes = await page.evaluate(async () => {
    const { protocol } = window as typeof window & {
      protocol: typeof import('../src/private-client/pkce')
    }
    const flow = await protocol.begin({
      origin: location.origin,
      domain: 'fixture.auth.us-east-2.amazoncognito.com',
      clientId: 'fixture',
    })
    const data = { state: new URL(flow.url).searchParams.get('state'), code: 'test-only' }
    const channel = new BroadcastChannel(flow.channelName)
    try {
      return (await flow.redeem({ origin: location.origin, target: channel, data }, channel)).scopes
    } finally {
      channel.close()
    }
  })
  expect(scopes).toEqual(['scans:read'])
  expect(requests).toEqual([origin + '/', origin + '/test.js', origin + '/oauth2/token'])
})
