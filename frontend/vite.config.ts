import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import Ajv from 'ajv/dist/2020'
import addFormats from 'ajv-formats'
import standalone from 'ajv/dist/standalone'
import { buildSync } from 'esbuild'
import api from '../contracts/openapi.json'

// Compile the schema at build time so neither browser needs unsafe-eval.
function validators(): Plugin {
  return {
    name: 'audit-contracts',
    resolveId(id) {
      if (id === 'virtual:validators') return '\0' + id
    },
    load(id) {
      if (id !== '\0virtual:validators') return
      const ajv = addFormats(new Ajv({ strict: false, code: { source: true, esm: true } }))
      const names = ['Compatibility', 'Page', 'Scan', 'Analysis', 'Error']
      for (const name of names)
        ajv.addSchema(
          { components: { schemas: api.components.schemas }, $ref: '#/components/schemas/' + name },
          name,
        )
      const contents = standalone(ajv, Object.fromEntries(names.map((n) => ['is' + n, n])))
      return buildSync({
        stdin: { contents, resolveDir: process.cwd() },
        bundle: true,
        write: false,
        format: 'esm',
      }).outputFiles[0].text
    },
  }
}
export default defineConfig(({ mode }) => {
  if (mode === 'test' && process.env.VITEST) return { plugins: [validators()] }
  if (mode !== 'private' && mode !== 'demo') throw Error('Unknown dashboard mode')
  return {
    root: 'src/' + (mode === 'demo' ? 'demo' : 'private-client'),
    plugins: [tailwindcss(), validators()],
    envDir: false,
    publicDir: false,
    build: {
      rollupOptions:
        mode === 'private'
          ? {
              input: {
                index: resolve('src/private-client/index.html'),
                callback: resolve('src/private-client/callback.html'),
              },
            }
          : {},
      outDir: '../../dist/' + mode,
      emptyOutDir: true,
      modulePreload: false,
    },
  }
})
