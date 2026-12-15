import { expect, type Page, type Route } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
export const grants = ['scans:read', 'scans:write', 'analysis:write']
export async function session(page: Page, scopes = grants, ttl = 60000) {
  await page.evaluate(
    ({ scopes, ttl }) =>
      (
        window as typeof window & {
          setAuditSession: (options: { token: string; scopes: string[]; expiresAt: number }) => void
        }
      ).setAuditSession({ token: 'synthetic', scopes, expiresAt: Date.now() + ttl }),
    { scopes, ttl },
  )
}
export async function launch(
  page: Page,
  mode: 'demo' | 'private',
  api?: (route: Route) => Promise<void>,
) {
  const origin = 'https://' + mode + '.invalid'
  const faults: string[] = []
  page.on('pageerror', (e) => faults.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !msg.text().startsWith('Failed to load resource'))
      faults.push(msg.text())
  })
  page.on('requestfailed', (r) => {
    if (r.failure()?.errorText !== 'net::ERR_ABORTED') faults.push('network failure')
  })
  await page.route('**/*', async (route) => {
    const u = new URL(route.request().url())
    if (u.origin === origin) {
      if (u.pathname === '/' || /^\/assets\/index-[\w-]+\.(js|css)$/.test(u.pathname))
        return route.fulfill({
          path:
            'dist/' +
            (mode === 'private' ? 'host' : mode) +
            (u.pathname === '/' ? '/index.html' : u.pathname),
        })
      if (u.pathname.startsWith('/v1/') && api) return api(route)
    }
    faults.push('unexpected network request')
    await route.abort()
  })
  if (mode === 'demo')
    await page.addInitScript(() => {
      localStorage.setItem('mode', 'private')
      sessionStorage.setItem('session', 'synthetic')
      for (const key of ['sessionStorage', 'localStorage', 'indexedDB', 'setAuditSession'])
        Object.defineProperty(window, key, {
          get() {
            console.error('session access')
            throw Error('blocked')
          },
        })
      Object.defineProperty(document, 'cookie', {
        get() {
          console.error('cookie access')
        },
      })
    })
  await page.goto(origin + '/?mode=private#private')
  return faults
}
export async function check(page: Page) {
  const overflow = await page.evaluate(() =>
    [...document.querySelectorAll('main,header,dialog[open],section,table,td,.actions,.tools')]
      .filter((e) => e.scrollWidth > e.clientWidth + 2)
      .map((e) => e.tagName + '.' + e.className),
  )
  expect(overflow).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}

export async function checkAccessibility(page: Page) {
  const violations = (
    await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  ).violations
  expect
    .soft(violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]))
    .toEqual([])
}
