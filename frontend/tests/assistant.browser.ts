import { existsSync } from 'node:fs'
import { test, expect } from '@playwright/test'
import { check, checkAccessibility, launch, session } from './browser-helpers'
import { examples } from '../src/demo/examples'

const active = '../openspec/changes/implement-ai-remediation-assistant/mockups/'
const output = existsSync(active + 'README.md') ? active + 'verify/' : 'dist/verify/assistant/'
const sample = examples.sample
for (const [size, width, height] of [
  ['desktop', 1440, 900],
  ['mobile', 390, 844],
] as const) {
  for (const mode of ['demo', 'private'] as const) {
    test('assistant ' + mode + ' ' + size, async ({ page }) => {
      await page.setViewportSize({ width, height })
      let calls = 0
      let release!: () => void
      const pending = new Promise<void>((resolve) => {
        release = resolve
      })
      const faults = await launch(page, mode, async (r) => {
        const req = r.request()
        if (req.url().endsWith('/assistant')) {
          expect(req.postDataJSON()).toEqual({ findingId: 'demo-f3' })
          const n = ++calls
          if (n === 1) await pending
          if (n === 3) return r.fulfill({ status: 429, json: {} })
          return r.fulfill({
            json: {
              source: n === 2 ? 'LOCAL' : 'BEDROCK',
              explanation: n === 2 ? 'Local review' : 'Reviewed impact',
            },
          })
        }
        if (req.url().endsWith('/analysis'))
          return r.fulfill({
            json: { source: 'LOCAL', explanation: 'Review the encryption state.' },
          })
        return r.fulfill({
          json: req.url().endsWith('/scans') ? { items: [sample], nextCursor: null } : sample,
        })
      })
      if (mode === 'private') await session(page)
      await page.getByRole('navigation').getByText('Findings', { exact: true }).click()
      const trigger = page.locator('.cell').filter({ hasText: 'Unencrypted EBS volume' })
      const dialog = page.getByRole('dialog')
      const ask = dialog.getByRole('button', { name: 'Explain with Bedrock' })
      async function open() {
        await trigger.focus()
        await page.keyboard.press('Enter')
        await expect(dialog).toContainText('Source: LOCAL')
        await expect(page.locator('.close')).toBeFocused()
      }
      async function close() {
        await page.keyboard.press('Escape')
        await expect(trigger).toBeFocused()
      }
      async function capture(i: number) {
        await check(page)
        await checkAccessibility(page)
        await page.screenshot({ path: output + i + '-' + size + '.png' })
      }
      await open()
      expect(calls).toBe(0)
      if (mode === 'demo') {
        await expect(ask).toHaveCount(0)
        await capture(0)
        await page.keyboard.press('Shift+Tab')
        await expect(dialog.locator('summary').last()).toBeFocused()
        await page.keyboard.press('Tab')
        await expect(page.locator('.close')).toBeFocused()
      } else {
        for (const el of await dialog.locator('summary').all()) await el.click()
        await dialog.evaluate((d) => (d.scrollTop = d.scrollHeight))
        await capture(1)
        await close()
        await open()
        await ask.click()
        await expect(dialog).toContainText('Preparing explanation')
        await expect.poll(() => calls).toBe(1)
        await capture(2)
        release()
        await expect(dialog).toContainText('Source: BEDROCK')
        await expect(ask).toBeFocused()
        await capture(3)
        await close()
        await open()
        await ask.click()
        await expect(dialog).toContainText('LOCAL · Fallback')
        await capture(4)
        await ask.click()
        await expect(dialog).toContainText('Explanation unavailable')
        await expect(dialog).toContainText('Local review')
        await capture(5)
        expect(calls).toBe(3)
      }
      await close()
      expect(faults).toEqual([])
    })
  }
}
test('late provider result cannot reach another finding', async ({ page }) => {
  let release!: () => void
  const pending = new Promise<void>((resolve) => {
    release = resolve
  })
  let started = false
  await launch(page, 'private', async (r) => {
    const url = r.request().url()
    if (url.endsWith('/assistant')) {
      started = true
      await pending
      return r.fulfill({ json: { source: 'BEDROCK', explanation: 'stale answer' } })
    }
    if (url.endsWith('/analysis'))
      return r.fulfill({ json: { source: 'LOCAL', explanation: 'Current' } })
    return r.fulfill({
      json: url.endsWith('/scans') ? { items: [sample], nextCursor: null } : sample,
    })
  })
  await session(page)
  await page.getByRole('navigation').getByText('Findings', { exact: true }).click()
  await page.locator('.cell').first().click()
  await page.getByText('Explain with Bedrock').click()
  await expect.poll(() => started).toBe(true)
  await page.keyboard.press('Escape')
  await page.locator('.cell').last().click()
  await expect(page.locator('dialog')).toContainText('Current')
  release()
  await page.locator('dialog summary').first().click()
  await expect(page.locator('dialog')).not.toContainText('stale answer')
})
