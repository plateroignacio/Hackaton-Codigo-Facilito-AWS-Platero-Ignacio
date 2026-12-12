import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  if (mode !== 'demo' && mode !== 'private') return {}
  const demo = mode === 'demo'
  return {
    plugins: [tailwindcss()],
    publicDir: false,
    envDir: false,
    build: {
      outDir: 'dist/' + mode,
      lib: {
        entry: demo ? 'src/demo/index.ts' : 'src/private-client/index.ts',
        formats: ['es'],
        fileName: () => 'index.js',
      },
    },
  }
})
