import { test, expect } from '@playwright/test'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { check, checkAccessibility } from './browser-helpers'
const origin = 'https://client.invalid'
const domain = 'fixture.auth.us-east-2.amazoncognito.com'
const clientId = 'fixture'
const mock = '../openspec/changes/implement-aws-infrastructure-deployment/mockups/'
for (const [size, width, height] of [
  ['desktop', 1440, 900],
  ['mobile', 390, 844],
] as const) {
  test('private OAuth ' + size, async ({ context, page }) => {
    await page.setViewportSize({ width, height })
    let scenario = 'state',
      exchanges = 0,
      reads = 0,
      challenge = '',
      logout = false
    const unexpected: string[] = []
    const logs: string[] = []
    context.on('console', (m) => logs.push(m.text()))
    context.on('weberror', () => unexpected.push('exception'))
    await context.route('**/*', async (r) => {
      const req = r.request()
      const u = new URL(req.url())
      const q = u.searchParams
      if (u.origin === origin) {
        if (
          ['/', '/callback.html'].includes(u.pathname) ||
          /^\/assets\/[\w-]+\.(js|css)$/.test(u.pathname)
        ) {
          return r.fulfill({
            path: 'dist/private' + (u.pathname === '/' ? '/index.html' : u.pathname),
            headers: { 'Referrer-Policy': 'no-referrer' },
          })
        }
        if (u.pathname === '/auth-config.json')
          return r.fulfill({
            json: {
              origin: scenario === 'config' ? 'https://elsewhere.invalid' : origin,
              clientId,
              domain,
            },
          })
        if (u.pathname === '/oauth2/token') {
          exchanges++
          const form = new URLSearchParams(req.postData()!)
          expect(req.method()).toBe('POST')
          expect(req.headers().origin).toBe(origin)
          expect(form.get('code')).toBe('temporary-code')
          expect(createHash('sha256').update(form.get('code_verifier')!).digest('base64url')).toBe(
            challenge,
          )
          const claims = {
            token_use: 'access',
            client_id: clientId,
            exp: Math.floor((await page.evaluate(() => Date.now())) / 1000) + 300,
            scope: 'nuvarkis/scans:read',
          }
          return r.fulfill({
            json: {
              token_type: 'Bearer',
              access_token:
                'stub.' + Buffer.from(JSON.stringify(claims)).toString('base64url') + '.signature',
              expires_in: scenario === 'expire' ? 7 : 300,
              refresh_token: 'unused-refresh',
            },
          })
        }
        if (u.pathname.startsWith('/v1/')) {
          reads++
          expect(req.headers().authorization).toMatch(/^Bearer stub\./)
          return r.fulfill({ json: { items: [], nextCursor: null } })
        }
      }
      if (u.origin === 'https://' + domain) {
        if (u.pathname === '/logout') {
          expect(q.get('logout_uri')).toBe(origin + '/')
          expect(q.get('client_id')).toBe(clientId)
          logout = true
          return r.fulfill({ contentType:'text/html',body:'<script>location.replace("https://client.invalid/")</script>' })
        }
        if (u.pathname === '/oauth2/authorize') {
          expect(q.get('redirect_uri')).toBe(origin + '/callback.html')
          expect(q.get('code_challenge_method')).toBe('S256')
          expect(q.get('response_type')).toBe('code')
          challenge = q.get('code_challenge')!
          const state = scenario === 'state' ? 'forged' : q.get('state')
          return r.fulfill({
            headers: { 'Cross-Origin-Opener-Policy': 'same-origin' },
            contentType: 'text/html',
            body:
              '<a href="' +
              origin +
              '/callback.html?code=temporary-code&state=' +
              state +
              (scenario === 'duplicate' ? '&code=extra' : '') +
              '">Continue</a>',
          })
        }
      }
      unexpected.push(u.pathname)
      return r.abort()
    })
    await page.clock.install()
    await page.goto(origin + '/?next=https://elsewhere.invalid')
    const button = page.getByRole('button', { name: 'Sign in with Amazon Cognito' })
    const capture = async (state: string) => {
      await check(page)
      await checkAccessibility(page)
      await page.screenshot({
        path:
          (existsSync(mock + 'access.html') ? mock + 'verify/' : 'dist/verify/') +
          state +
          '-' +
          size +
          '.png',
      })
    }
    await expect(button).toBeVisible()
    expect(await page.evaluate(() => 'setAuditSession' in window)).toBe(false)
    await capture('start')
    await page.keyboard.press('Tab')
    await expect(button).toBeFocused()
    for (scenario of ['state', 'duplicate', 'cancel', 'config', 'expire', 'success']) {
      const opening = page.waitForEvent('popup')
      if (scenario === 'state') await page.keyboard.press('Enter')
      else await button.click()
      const popup = await opening
      if (scenario === 'state') await capture('pending')
      if (scenario === 'cancel') await popup.close()
      else if (scenario !== 'config') await popup.getByText('Continue').click({ noWaitAfter: true })
      if (['state', 'cancel'].includes(scenario)) await page.clock.fastForward(181000)
      if (!['expire', 'success'].includes(scenario)) {
        await expect(page.getByRole('alert')).toBeVisible()
        expect([exchanges, reads]).toEqual([0, 0])
        if (scenario === 'state') await capture('error')
        continue
      }
      await expect(page.getByRole('status')).toContainText('No audits')
      await check(page)
      expect(
        await page.evaluate(
          () => localStorage.length + sessionStorage.length + document.cookie.length,
        ),
      ).toBe(0)
      if (scenario === 'success') await page.getByRole('button', { name: 'Sign out' }).click()
      await expect(button).toBeVisible()
    }
    expect([logout, exchanges, reads]).toEqual([true, 2, 2])
    expect(logs.join(' ')).not.toMatch(/stub\.|unused-refresh|temporary-code/)
    expect(unexpected).toEqual([])
  })
}
