import { Problem, type Page, type Scan } from './source'

// Field order is immaterial for JSON objects. Array order is part of the stored snapshot.
function canonical(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']'
  if (value && typeof value === 'object')
    return (
      '{' +
      Object.entries(value)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([k, v]) => JSON.stringify(k) + ':' + canonical(v))
        .join(',') +
      '}'
    )
  return JSON.stringify(value)
}
export class Pages {
  private cursors = new Set<string>()
  private records = new Map<string, Scan>()
  cursor: string | null = null
  append({ items, nextCursor }: Page) {
    if (nextCursor !== null && (!nextCursor || this.cursors.has(nextCursor))) throw new Problem(422)
    const updated = new Map(this.records)
    for (const item of items) {
      const prior = updated.get(item.scanId)
      if (prior && canonical(prior) !== canonical(item)) throw new Problem(422)
      updated.set(item.scanId, item)
    }
    if (nextCursor !== null) this.cursors.add(nextCursor)
    this.records = updated
    this.cursor = nextCursor
    return [...updated.values()]
  }
}
