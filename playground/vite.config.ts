import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const playgroundRoot = fileURLToPath(new URL('.', import.meta.url))
const packageRoot = fileURLToPath(new URL('..', import.meta.url))
const sourceEntry = fileURLToPath(new URL('../src/index.ts', import.meta.url))

export default defineConfig(({ command }) => ({
  base: command === 'serve' ? '/' : './',
  root: playgroundRoot,
  plugins: [react()],
  resolve: {
    alias: {
      '@present-day/carousel': sourceEntry,
    },
    dedupe: ['react', 'react-dom'],
  },
  server: {
    port: 5175,
    fs: {
      allow: [playgroundRoot, packageRoot],
    },
  },
}))
