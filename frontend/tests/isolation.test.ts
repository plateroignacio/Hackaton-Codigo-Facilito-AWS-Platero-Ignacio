import { build } from 'vite'
import { expect, test, vi, afterEach } from 'vitest'

afterEach(() => {
  vi.unstubAllEnvs()
})
test('reject unknown release modes', async () => {
  await expect(build({ mode: 'unknown', logLevel: 'silent', build: { write: false } })).rejects.toThrow(
    'Unknown dashboard mode',
  )
})
test.each(['demo', 'private'])(
  '%s has an isolated module graph',
  async (mode) => {
    vi.stubEnv('NODE_ENV', 'production')
    const directory = mode === 'demo' ? 'demo' : 'private-client'
    const ids: string[] = []
    const output = await build({
      mode,
      logLevel: 'silent',
      plugins: [
        {
          name: 'inspect-all',
          generateBundle() {
            ids.push(...this.getModuleIds())
          },
        },
      ],
      build: { write: false },
    })
    const results = Array.isArray(output) ? output : [output]
    expect(ids.length).toBeGreaterThan(10)
    for (const raw of ids) {
      const id = raw.replaceAll('\\', '/').replace(/^\0/, '')
      if (id.startsWith('vite:') || id === 'virtual:validators' || id === 'commonjsHelpers.js') continue
      expect(id).toMatch(
        new RegExp(
          '/(node_modules/(react(-dom)?|scheduler)/|src/(' +
            directory +
            '|shared)/|design-system/assets/logo.svg)',
        ),
      )
    }
    for (const result of results) {
      if (!('output' in result)) throw Error('Unexpected watch build')
      expect(result.output.map((x) => x.fileName)).toContain('index.html')
      for (const file of result.output) {
        if (file.type === 'chunk') expect([...file.imports, ...file.dynamicImports]).toEqual([])
        const text = file.type === 'chunk' ? file.code : Buffer.from(file.source).toString()
        expect(text.match(/AKIA[A-Z0-9]{16}|-----BEGIN .*PRIVATE KEY|ASIA[A-Z0-9]{16}/g)).toBeNull()
        if (mode === 'demo') {
          expect(
            text.match(
              /fetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|\/v1\/|Authorization|Bearer |setAuditSession|scans:read|localStorage|sessionStorage|https?:\/\/(?!www\.w3\.org\/|react\.dev\/errors\/)/gi,
            ),
          ).toBeNull()
        } else expect(text.match(/demo-f\d|Sample audit|2c91bb30|974d8a12/g)).toBeNull()
      }
    }
  },
  20000,
)
