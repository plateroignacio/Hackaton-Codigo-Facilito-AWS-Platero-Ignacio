import { isPage, isScan, isAnalysis } from 'virtual:validators'
import { examples, descriptions } from './examples'
import { valid, type Source } from '../shared/source'
const items = Object.values(examples)
export const demo: Source = {
  names: Object.fromEntries(
    items.map((s, i) => [s.scanId, ['Sample audit', 'Partial audit', 'No findings', 'Failed audit'][i]]),
  ),
  samples: Object.fromEntries(
    Object.entries(descriptions).map(([id, d]) => [id, { ...d, label: d.kind }]),
  ),
  async page() {
    return valid(isPage, { items, nextCursor: null })
  },
  async read(id) {
    return valid(
      isScan,
      items.find((s) => s.scanId === id),
    )
  },
  async explain(_, id) {
    return valid(isAnalysis, { source: 'LOCAL', explanation: descriptions[id]?.action })
  },
}
