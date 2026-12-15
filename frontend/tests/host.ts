import { build } from 'vite'
// Inject the C-04 synthetic session adapter only into a separate test artifact.
export default async function setup() {
  await build({
    mode: 'private',
    logLevel: 'silent',
    build: { outDir: '../../dist/host' },
    plugins: [
      {
        name: 'synthetic-host',
        enforce: 'pre',
        transform(code, id) {
          if (id.replaceAll('\\', '/').endsWith('/private-client/index.ts'))
            return code + "\nObject.defineProperty(window,'setAuditSession',{value:setSession})"
        },
      },
    ],
  })
}
