import { existsSync } from 'node:fs'
import { expect, test, type Page, type Route } from '@playwright/test'
import { check, checkAccessibility, launch, session } from './browser-helpers'
import { examples } from '../src/demo/examples'
import type { Scan } from '../src/shared/source'

const active = '../openspec/changes/implement-security-score-history/mockups/'
const output = existsSync(active + 'README.md') ? active + 'verify/' : 'dist/verify/history/'
const sizes = [
  ['desktop', 1440, 900],
  ['mobile', 390, 844],
] as const
const baseline = {
  ...examples.sample,
  scanId: 'start',
  createdAt: '2026-12-06T14:32:00Z',
  score: 72.35,
}
const partial = { ...examples.partial, scanId: 'gap', createdAt: '2026-12-09T14:32:00Z' }
const current = { ...examples.clean, scanId: 'end', createdAt: '2026-12-12T14:32:00Z', score: 80 }
const failed = { ...examples.failed, scanId: 'failed', createdAt: '2026-12-13T14:32:00Z' }

async function history(page: Page) {
  const nav = page.getByRole('navigation').getByText('History', { exact: true })
  await nav.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Security History' })).toBeVisible()
}

async function capture(page: Page, name: string) {
  await check(page)
  await checkAccessibility(page)
  await page.evaluate(() => {
    // A full-page capture keeps sticky elements at their last viewport position.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    window.scrollTo(0, 0)
  })
  await page.screenshot({ path: output + name + '.png', fullPage: true })
}

// Emulate the private read-only API. Fail on writes, unknown paths or accidental extra parameters.
function privateApi(items: Scan[], pairStatus = 'COMPATIBLE', nextCursor: string | null = null) {
  const calls: string[] = []
  async function handle(route: Route) {
    const req = route.request()
    const { pathname, search, searchParams } = new URL(req.url())
    calls.push(pathname + search)
    expect(req.headers().authorization).toBe('Bearer synthetic')
    expect(req.method()).toBe('GET')
    expect(req.postData()).toBeNull()
    if (pathname === '/v1/scans') {
      expect(search).toBe('')
      return route.fulfill({ json: { items, nextCursor } })
    }
    const scan = items.find((s) => pathname === '/v1/scans/' + s.scanId)
    if (scan) return route.fulfill({ json: scan })
    const pair = items.find((s) => pathname === '/v1/scans/' + s.scanId + '/compatibility')
    expect(pair).toBeDefined()
    expect([...searchParams.keys()]).toEqual(['baselineId'])
    const baselineId = searchParams.get('baselineId')
    expect(items.some((s) => s.scanId === baselineId)).toBe(true)
    return route.fulfill({ json: { baselineId, currentId: pair!.scanId, status: pairStatus } })
  }
  return { calls, handle }
}

for (const [size, width, height] of sizes) {
  for (const mode of ['demo', 'private'] as const) {
    test(
      'history ' + mode + ' ' + size + ' keeps the selected pair and original evidence',
      async ({ page }) => {
        await page.setViewportSize({ width, height })
        const api = privateApi([current, baseline, partial])
        const faults = await launch(page, mode, mode === 'demo' ? undefined : api.handle)
        if (mode === 'private') await session(page, ['scans:read'])
        await expect(page.locator('.value strong')).toBeVisible()
        await history(page)
        const base = page.getByRole('combobox', { name: 'Baseline', exact: true })
        const end = page.getByRole('combobox', { name: 'Current', exact: true })
        const main = page.locator('main')
        const demo = mode === 'demo'
        await expect(base).toHaveValue(demo ? 'demo-f' : 'start')
        await expect(end).toHaveValue(demo ? 'demo-e' : 'end')
        if (demo) {
          await expect(page.locator('header .demo')).toHaveText('DEMO · Synthetic data')
          await base.selectOption('demo-a')
        }
        await expect(main).toContainText(demo ? '+15' : '+7.65')
        const table = page.getByRole('table', { name: 'Audit history' })
        await expect(table.locator('tbody tr')).toHaveCount(demo ? 4 : 3)
        await expect(table.locator('tbody tr').first()).toContainText('Dec 12')
        await expect(table.locator('tbody tr').nth(1)).toContainText('61.11%')
        await expect(table.locator('tbody tr').nth(2)).toContainText('Dec 6')
        const firstRow = table.locator('tbody tr').first()
        for (const level of ['Critical', 'High', 'Medium', 'Low']) {
          const cell = firstRow.locator('td[data-label="' + level + '"]')
          await expect(cell).toBeVisible()
          if (size === 'mobile')
            expect(await cell.evaluate((el) => getComputedStyle(el, '::before').content)).toBe(
              '"' + level + '"',
            )
        }
        await expect(page.getByRole('img', { name: /Score over time/i })).toBeVisible()
        const tree = await main.ariaSnapshot()
        for (const word of ['Critical', 'High', 'Medium', 'Low', 'Coverage', 'Audit history'])
          expect(tree).toContain(word)
        if (demo) await expect(page.locator('.history-counts b')).toHaveText(['1', '2', '2'])
        await capture(page, mode + '-comparison-' + size)
        const summary = page.getByText('Review changes', { exact: true })
        await summary.focus()
        await page.keyboard.press('Enter')
        const filter = page.getByLabel('Filter changes')
        await filter.selectOption('RESOLVED')
        const changes = page.getByRole('list', { name: 'Finding changes' })
        const item = changes
          .getByRole('listitem')
          .filter({ hasText: 'Unrestricted IAM permissions' })
        const button = item.getByRole('button', { name: /Baseline evidence/i })
        await button.focus()
        await page.keyboard.press('Enter')
        const dialog = page.getByRole('dialog')
        await expect(dialog).toContainText('Unrestricted IAM permissions')
        if (demo) {
          await expect(dialog).toContainText('DEMO · Synthetic data')
          await expect(dialog).toContainText('IAM → Policies')
          await expect(dialog).toContainText('Source: LOCAL')
        } else await expect(dialog).toContainText(baseline.controls[3].evidenceSummary)
        await check(page)
        await page.keyboard.press('Escape')
        await expect(button).toBeFocused()
        await expect(filter).toHaveValue('RESOLVED')
        await expect(base).toHaveValue(demo ? 'demo-a' : 'start')
        await expect(end).toHaveValue(demo ? 'demo-e' : 'end')
        await summary.click()
        await base.selectOption(demo ? 'demo-b' : 'gap')
        await expect(main).toContainText('Score change unavailable')
        await expect(main).toContainText(/unverified/i)
        await expect(main).not.toContainText(demo ? '+15' : '+7.65')
        await capture(page, mode + '-partial-' + size)
        if (!demo)
          expect(api.calls.filter((url) => url.includes('/compatibility?'))).toEqual([
            '/v1/scans/end/compatibility?baselineId=start',
            '/v1/scans/end/compatibility?baselineId=gap',
          ])
        await table.locator('tbody tr').nth(2).getByRole('button').click()
        await expect(page.getByRole('heading', { name: 'Security Overview' })).toBeVisible()
        await expect(page.locator('.value strong')).toHaveText(demo ? '50' : '72.35')
        expect(faults).toEqual([])
      },
    )
  }
  test(
    'private history ' + size + ' handles missing data and discontinuities',
    async ({ page }) => {
      await page.setViewportSize({ width, height })
      let api = privateApi([])
      const faults = await launch(page, 'private', (r) => api.handle(r))
      for (const [name, items, status, message] of [
        ['empty', [], 'COMPATIBLE', /No audits yet/i],
        ['single', [current], 'COMPATIBLE', /second audit/i],
        ['unverified', [current, baseline], 'UNVERIFIED', /continuity cannot be verified/i],
        ['incompatible', [current, baseline], 'INCOMPATIBLE', /scopes differ|incompatible/i],
        ['failed', [failed, baseline], 'COMPATIBLE', /Score change unavailable/i],
      ] as const) {
        api = privateApi([...items], status)
        await session(page, ['scans:read'])
        await history(page)
        await expect(page.locator('main')).toContainText(message)
        await expect(page.locator('main')).not.toContainText('+7.65')
        if (name === 'failed') {
          await expect(page.locator('tbody tr').first()).toContainText('No score')
          await expect(page.locator('main')).toContainText(/unverified/i)
        }
        await capture(page, 'private-' + name + '-' + size)
      }
      expect(faults).toEqual([])
    },
  )
}

for (const [size, width, height] of sizes)
  test(
    'on-demand pagination ' +
      size +
      ' preserves the first page after failure and deduplicates overlaps',
    async ({ page }) => {
      await page.setViewportSize({ width, height })
      let release!: () => void
      const wait = new Promise<void>((resolve) => (release = resolve))
      const first = privateApi([current], 'COMPATIBLE', 'a+/=')
      const second = privateApi([current, baseline, partial])
      let moreCalls = 0
      const faults = await launch(page, 'private', async (route) => {
        const url = new URL(route.request().url())
        if (url.pathname === '/v1/scans' && url.search) {
          expect(url.search).toBe('?cursor=a%2B%2F%3D')
          if (++moreCalls === 1) {
            await wait
            return route.fulfill({ status: 503, body: 'do-not-display' })
          }
          return route.fulfill({ json: { items: [baseline, current, partial], nextCursor: null } })
        }
        return moreCalls ? second.handle(route) : first.handle(route)
      })
      await session(page, ['scans:read'])
      await expect(page.locator('.value strong')).toHaveText('80')
      await history(page)
      const more = page.getByRole('button', { name: 'Load more audits' })
      await expect(more).toBeEnabled()
      expect(moreCalls).toBe(0)
      expect(first.calls).toEqual(['/v1/scans', '/v1/scans/end'])
      await more.click()
      await expect(more).toBeDisabled()
      await expect(page.locator('main')).toContainText('Loading audit history')
      await capture(page, 'private-loading-' + size)
      release()
      await expect(page.locator('main')).toContainText(/unavailable|failed|try again|retry/i)
      await expect(page.locator('main')).not.toContainText('do-not-display')
      await expect(page.locator('tbody tr')).toHaveCount(1)
      await capture(page, 'private-error-' + size)
      await more.click()
      await expect(page.locator('tbody tr')).toHaveCount(3)
      await expect(more).toHaveCount(0)
      expect(moreCalls).toBe(2)
      expect(faults).toEqual([])
    },
  )

test('ignore a late compatibility decision after session replacement', async ({ page }) => {
  let release!: () => void
  const wait = new Promise<void>((resolve) => (release = resolve))
  let requests = 0
  const first = privateApi([current, baseline], 'COMPATIBLE', 'old')
  const second = privateApi([])
  const faults = await launch(page, 'private', async (route) => {
    if (route.request().url().includes('/compatibility?')) {
      requests++
      await wait
      return first.handle(route)
    }
    return requests ? second.handle(route) : first.handle(route)
  })
  await session(page, ['scans:read'])
  await history(page)
  await expect.poll(() => requests).toBe(1)
  await session(page, ['scans:read'])
  await expect(page.locator('main')).toContainText(/No audits yet/i)
  release()
  await history(page)
  await expect(page.locator('main')).toContainText(/No audits yet/i)
  await expect(page.locator('main')).not.toContainText('+7.65')
  await expect(page.locator('tbody tr')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Load more audits' })).toHaveCount(0)
  expect(second.calls).toEqual(['/v1/scans'])
  expect(faults).toEqual([])
})

test('history reflows at 200% and exposes keyboard focus', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const faults = await launch(page, 'demo')
  await page.evaluate(() => (document.documentElement.style.zoom = '200%'))
  await history(page)
  const base = page.getByRole('combobox', { name: 'Baseline', exact: true })
  await base.focus()
  await page.keyboard.press('Tab')
  const current = page.getByRole('combobox', { name: 'Current', exact: true })
  await expect(current).toBeFocused()
  expect(await current.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe('none')
  await check(page)
  await page.setViewportSize({ width: 720, height: 450 })
  await page.evaluate(() => (document.documentElement.style.zoom = '100%'))
  await check(page)
  expect(faults).toEqual([])
})
