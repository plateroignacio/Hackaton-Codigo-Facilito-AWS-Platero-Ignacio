import { existsSync } from 'node:fs'
import { test, expect, type Page, type Route } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { examples } from '../src/demo/examples'
const sample = examples.sample
const grants = ['scans:read', 'scans:write', 'analysis:write']
async function session(page: Page, scopes = grants, ttl = 60000) {
  await page.evaluate(
    ({ scopes, ttl }) =>
      (window as any).setAuditSession({ token: 'synthetic', scopes, expiresAt: Date.now() + ttl }),
    { scopes, ttl },
  )
}
async function launch(page: Page, mode: string, api?: (route: Route) => Promise<void>) {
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
          path: 'dist/' + mode + (u.pathname === '/' ? '/index.html' : u.pathname),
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
async function check(page: Page) {
  const overflow = await page.evaluate(() =>
    [...document.querySelectorAll('main,header,dialog[open],section,table,td,.actions,.tools')]
      .filter((e) => e.scrollWidth > e.clientWidth + 2)
      .map((e) => e.tagName + '.' + e.className),
  )
  expect(overflow).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}
const mockups = '../openspec/changes/implement-security-dashboard/mockups/'
const path = existsSync(mockups + 'README.md') ? mockups + 'verify/' : 'dist/verify/'
for (const [size, width, height] of [
  ['desktop', 1440, 900],
  ['mobile', 390, 844],
] as const)
  for (const mode of ['demo', 'private'])
    test(mode + ' ' + size, async ({ page }) => {
      await page.setViewportSize({ width, height })
      const calls: string[] = []
      const faults = await launch(page, mode, async (r) => {
        const req = r.request(),
          url = new URL(req.url())
        calls.push(url.pathname + url.search)
        expect(req.headers().authorization).toBe('Bearer synthetic')
        if (url.pathname.endsWith('/analysis')) {
          expect(req.postDataJSON()).toEqual({ findingId: 'demo-f0' })
          return r.fulfill({
            json: {
              source: 'BEDROCK',
              explanation:
                'Review the policy with its owner. Limit access to the actions and resources this role needs.',
            },
          })
        }
        return r.fulfill({
          json: url.pathname.endsWith('/scans')
            ? url.search
              ? { items: [examples.partial], nextCursor: null }
              : { items: [sample], nextCursor: 'a+/=' }
            : sample,
        })
      })
      if (mode === 'private') {
        await expect(page.getByText(/Access required/)).toBeVisible()
        await session(page)
      }
      const nav = (name: string) => page.getByRole('navigation').getByText(name, { exact: true }).click()
      async function capture(name: string) {
        await check(page)
        if (mode === 'demo')
          await expect(
            page.locator(name === 'finding-details' ? 'dialog .demo' : 'header .demo'),
          ).toHaveText('DEMO · Synthetic data')
        const violations = (
          await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
        ).violations
        expect
          .soft(violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]))
          .toEqual([])
        await page.screenshot({
          path: path + (mode === 'demo' ? '' : 'private-') + name + '-' + size + '.png',
          fullPage: name !== 'finding-details',
        })
      }
      await expect(page.locator('.value strong')).toHaveText('50')
      await expect(page.locator('.score dd')).toHaveText(['100%', '6 / 6', '3'])
      await expect(page.locator('.legend b')).toHaveText(['1', '2', '1', '0'])
      await expect(page.locator('.meta')).toContainText('14:32 UTC')
      await expect(page.locator('.meta')).toContainText('us-east-2')
      await page.keyboard.press('Tab')
      await expect(page.locator('.skip')).toBeFocused()
      expect(await page.locator('.skip').evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid')
      await page.keyboard.press('Enter')
      await expect(page.locator('main')).toBeFocused()
      await page.locator('main').blur()
      await capture('security-overview')
      await nav('Findings')
      await capture('security-findings')
      expect(await page.locator('main').ariaSnapshot()).toContain('Audit findings')
      const first = page.locator('.cell').first()
      await expect(first).toContainText('IAM')
      await first.focus()
      await page.keyboard.press('Enter')
      await expect(page.locator('.close')).toBeFocused()
      await expect(page.locator('dialog')).toContainText(mode === 'demo' ? 'Simulated' : 'BEDROCK')
      await expect(page.locator('dialog img')).toHaveCount(0)
      await capture('finding-details')
      await page.keyboard.press('Escape')
      await expect(first).toBeFocused()
      await page.getByRole('searchbox').fill('sSh')
      await page.getByLabel('Filter by severity').selectOption('HIGH')
      await page.getByLabel('Filter by control').selectOption('NUV-002')
      await expect(page.locator('.result')).toHaveText('1 of 4 findings')
      if (mode === 'demo') {
        await first.click()
        await page.keyboard.press('Escape')
        await expect(page.getByRole('searchbox')).toHaveValue('sSh')
      }
      await page.getByRole('searchbox').fill('unmatched')
      await expect(page.locator('.empty')).toContainText('No matches')
      await page.getByRole('button', { name: 'Reset filters' }).click()
      await expect(page.locator('.cell')).toHaveCount(4)
      await nav('Controls')
      await expect(page.locator('details')).toHaveCount(6)
      await expect(page.locator('details[open]')).toContainText(sample.controls[3].evidenceSummary)
      await capture('security-controls')
      await nav('Overview')
      await expect(page.locator('.value strong')).toHaveText('50')
      if (mode === 'demo') {
        const select = page.getByLabel('Synthetic scenario')
        await select.selectOption('demo-b')
        await expect(page.locator('.score dd')).toHaveText(['61.11%', '3 / 6', '1'])
        await expect(page.locator('.quick .tag')).toHaveText([
          'Pass',
          'Fail',
          'Unknown',
          'Error',
          'Not applicable',
          'Pass',
        ])
        await select.selectOption('demo-c')
        await expect(page.locator('.empty')).toContainText('No findings')
        await select.selectOption('demo-d')
        await expect(page.locator('.value')).toHaveText('No score')
        await expect(page.locator('.score dd').first()).toHaveText('0%')
        await check(page)
      } else
        expect(calls).toEqual([
          '/v1/scans',
          '/v1/scans?cursor=a%2B%2F%3D',
          '/v1/scans/demo-a',
          '/v1/scans/demo-a/analysis',
        ])
      expect(faults).toEqual([])
    })

test('loading, late response, empty history, expiry and reset', async ({ page }) => {
  let release!: () => void
  const wait = new Promise<void>((resolve) => (release = resolve))
  let count = 0
  await launch(page, 'private', async (r) => {
    if (++count === 1) {
      await wait
      return r.fulfill({ json: { items: [sample], nextCursor: 'old' } })
    }
    return r.fulfill({ json: { items: [], nextCursor: null } })
  })
  await session(page)
  await expect.poll(() => count).toBe(1)
  await expect(page.getByRole('status')).toContainText('Loading')
  await session(page, grants, 1200)
  await expect(page.getByRole('status')).toContainText('No audits')
  release()
  await expect(page.getByRole('status')).toContainText('Access required')
  expect(count).toBe(2)
  await expect(page.locator('.score')).toHaveCount(0)
})

test('private error recovery and contract failures', async ({ page }) => {
  let status = 400
  const duplicate = structuredClone(sample)
  duplicate.controls[1] = duplicate.controls[0]
  await launch(page, 'private', (r) =>
    status < 300
      ? r.fulfill({
          json: {
            items: [status === 200 ? duplicate : { ...sample, schemaVersion: 2 }],
            nextCursor: null,
          },
        })
      : r.fulfill({ status, body: 'internal details' }),
  )
  for (const [code, label] of [
    [400, 'Invalid request'],
    [403, 'Permission required'],
    [404, 'Audit not found'],
    [429, 'Please wait'],
    [503, 'Service unavailable'],
    [502, 'Unable to reach'],
    [201, 'Incompatible'],
    [200, 'Incompatible'],
    [401, 'Access required'],
  ] as const) {
    status = code
    if (code === 400) await session(page)
    else await page.getByRole('button', { name: 'Check history' }).click()
    await expect(page.locator('main')).toContainText(label)
    await expect(page.locator('main')).not.toContainText('internal details')
    await expect(page.locator('.score,.item')).toHaveCount(0)
  }
})

test('explicit creation, double click, history before retry, 201 only', async ({ page }) => {
  let posts = 0,
    status = 503
  page.on('dialog', (d) => d.accept())
  await launch(page, 'private', async (r) => {
    if (r.request().method() === 'POST') {
      posts++
      expect(r.request().postData()).toBe('{}')
      return r.fulfill({ status, json: examples.clean })
    }
    return r.fulfill({ json: { items: [], nextCursor: null } })
  })
  await session(page)
  const button = page.getByRole('button', { name: 'New audit' })
  for (const response of [503, 200, 201]) {
    status = response
    await expect(button).toBeEnabled()
    await button.evaluate((el) => {
      if (el instanceof HTMLButtonElement) {
        el.click()
        el.click()
      }
    })
    if (status !== 201) {
      await expect(page.getByRole('alert')).toContainText('Creation unconfirmed')
      await expect(button).toBeDisabled()
      await expect(page.locator('.score')).toHaveCount(0)
      await page.getByRole('button', { name: 'Check history' }).click()
    }
  }
  await expect(page.locator('.value strong')).toHaveText('100')
  expect(posts).toBe(3)
})

test('partial score, evidence survives missing permission or analysis failure', async ({ page }) => {
  const audit = { ...examples.partial, score: 72.35, coverage: 80 }
  let requests = 0
  await launch(page, 'private', async (r) => {
    if (r.request().method() === 'POST') {
      requests++
      return r.fulfill({ status: 503, body: 'secret' })
    }
    return r.fulfill({
      json: r.request().url().endsWith('/scans') ? { items: [audit], nextCursor: null } : audit,
    })
  })
  for (const scopes of [['scans:read'], grants]) {
    await session(page, scopes)
    await expect(page.locator('.value strong')).toHaveText('72.35')
    await expect(page.locator('.score dd').first()).toHaveText('80%')
    await expect(page.locator('.notice')).toContainText('Provisional')
    await page.locator('.legend a').nth(1).click()
    await expect(page.getByLabel('Filter by severity')).toHaveValue('HIGH')
    await page.getByRole('searchbox').fill('2C91')
    await expect(page.locator('.cell')).toHaveCount(2)
    await page.locator('.cell').first().click()
    const modal = page.getByRole('dialog')
    await expect(modal).toContainText(audit.controls[1].evidenceSummary)
    await expect(modal).toContainText(
      scopes.length === 1 ? 'Permission required' : 'Recommendation unavailable',
    )
    await expect(modal).not.toContainText('secret')
    await page.keyboard.press('Escape')
    await page.getByRole('navigation').getByText('Overview').click()
    await expect(page.locator('.value strong')).toHaveText('72.35')
  }
  expect(requests).toBe(1)
})

test('zero, unavailable, uncertain and low severity', async ({ page }) => {
  const zero = structuredClone(sample)
  zero.score = 0
  zero.controls[1].findings[0].severity = 'LOW'
  const na = {
    ...examples.clean,
    score: null,
    coverage: null,
    controls: examples.clean.controls.map((c) => ({ ...c, status: 'NOT_APPLICABLE' })),
  }
  const mixed = structuredClone(examples.partial)
  mixed.controls[1].findings = []
  mixed.controls[1].status = 'PASS'
  const audits = [zero, na, mixed]
  await launch(page, 'private', async (r) => {
    const id = r.request().url().split('/').pop()
    return r.fulfill({
      json: id === 'scans' ? { items: audits, nextCursor: null } : audits.find((a) => a.scanId === id),
    })
  })
  await session(page)
  await expect(page.locator('.value strong')).toHaveText('0')
  await expect(page.locator('.legend b')).toHaveText(['1', '1', '1', '1'])
  await page.getByLabel('Select audit').selectOption(na.scanId)
  await expect(page.locator('.score dd').first()).toHaveText('Not available')
  await page.getByLabel('Select audit').selectOption(mixed.scanId)
  await expect(page.locator('.empty')).toContainText('No confirmed findings. Coverage is incomplete.')
})

test('200% reflow, keyboard and reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 720, height: 450 })
  await launch(page, 'demo')
  await expect(page.locator('.item').first()).toBeVisible()
  expect(
    await page
      .locator('.item')
      .first()
      .evaluate((el) => getComputedStyle(el).transitionDuration),
  ).toBe('0s')
  await check(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.evaluate(() => (document.documentElement.style.zoom = '200%'))
  for (const view of ['Overview', 'Controls', 'Findings']) {
    await page.getByRole('navigation').getByText(view).click()
    await check(page)
  }
  await page.locator('.cell').first().focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.close')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.locator('.close')).toBeFocused()
  await check(page)
})

test('untrusted analysis, long reference and identity switch clear modal and filters', async ({
  page,
}) => {
  const data = structuredClone(sample)
  data.controls[3].findings[0].resourceRef = 'a'.repeat(128)
  let empty = false
  await page.setViewportSize({ width: 390, height: 844 })
  await launch(page, 'private', async (r) => {
    const url = r.request().url()
    return r.fulfill({
      json: url.endsWith('/analysis')
        ? { source: 'LOCAL', explanation: '<img src=x onerror=alert(1)>' }
        : url.endsWith('/scans')
          ? { items: empty ? [] : [data], nextCursor: null }
          : data,
    })
  })
  await session(page)
  await page.getByRole('navigation').getByText('Findings').click()
  await page.getByRole('searchbox').fill('iam')
  await expect(page.locator('.cell')).toHaveCount(1)
  await check(page)
  await page.locator('.cell').click()
  await expect(page.locator('dialog')).toContainText('<img src=x')
  await expect(page.locator('dialog img')).toHaveCount(0)
  await check(page)
  empty = true
  await session(page, ['scans:read'])
  await expect(page.locator('main')).toContainText('No audits')
  await expect(page.locator('dialog,.cell,.score,input')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'New audit' })).toHaveCount(0)
})
