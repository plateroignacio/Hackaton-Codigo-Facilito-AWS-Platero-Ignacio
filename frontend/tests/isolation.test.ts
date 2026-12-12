import { build } from 'vite'
import { expect, test } from 'vitest'

// C-01 has only two entry points. Revisit this allowlist with the C-04 UI.
test.each(['demo', 'private'])('%s has a standalone module graph', async mode => {
  const output = await build({ mode, logLevel: 'silent', build: { write: false } })
  const results = Array.isArray(output) ? output : [output]
  expect(results).toHaveLength(1)
  for (const result of results) {
    if (!('output' in result)) throw new Error('Unexpected watch build')
    expect(result.output).toHaveLength(1)
    const entry = result.output[0]
    if (entry.type !== 'chunk') throw new Error('Missing entry chunk')
    const directory = mode === 'demo' ? 'demo' : 'private-client'
    expect(entry.moduleIds).toHaveLength(1)
    expect(entry.moduleIds[0].replaceAll('\\', '/')).toMatch(
      new RegExp('/src/' + directory + '/index[.]ts$'),
    )
    expect([...entry.imports, ...entry.dynamicImports]).toEqual([])
    expect(entry.code).toContain(JSON.stringify(mode))
    expect(entry.code).not.toMatch(/https?:|fetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|\/v1\//i)
  }
})
