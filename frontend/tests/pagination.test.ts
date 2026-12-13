import { test, expect } from 'vitest'
import { Pages } from '../src/shared/pagination'
import { examples } from '../src/demo/examples'
test('overlap, conflict and cycles do not corrupt the current window', () => {
  const pages = new Pages(),
    item = examples.sample
  expect(pages.append({ items: [item, item], nextCursor: 'opaque' })).toEqual([item])
  expect(() => pages.append({ items: [{ ...item, score: 0 }], nextCursor: 'different' })).toThrow()
  expect(() => pages.append({ items: [], nextCursor: 'opaque' })).toThrow()
  expect(pages.cursor).toBe('opaque')
  expect(pages.append({ items: [item, examples.partial], nextCursor: null })).toEqual([
    item,
    examples.partial,
  ])
  expect(pages.cursor).toBeNull()
})
