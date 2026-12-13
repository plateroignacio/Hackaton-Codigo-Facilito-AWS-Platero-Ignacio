import { test, expect } from 'vitest'
import { guides } from '../src/shared/guides'

test('all six guides keep inspection examples static and scoped', () => {
  expect(Object.keys(guides)).toEqual([
    'NUV-001',
    'NUV-002',
    'NUV-003',
    'NUV-004',
    'NUV-005',
    'NUV-006',
  ])
  for (const guide of Object.values(guides)) {
    expect(guide.review).toContain('→')
    for (const line of guide.cli.split('\n')) {
      expect(line).toMatch(/^aws \w+ (get|describe|list)-[\w-]+( --[\w-]+ <[A-Z_]+>)+$/)
    }
    for (const text of [guide.caution, guide.verify, guide.risk, guide.limits]) {
      expect(text.length).toBeGreaterThan(20)
    }
    if (guide.terraform) expect(guide.terraform).not.toMatch(/apply|exec|provisioner/)
  }
})
