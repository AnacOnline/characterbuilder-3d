import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig, type Plugin } from 'vite'

/**
 * GitHub Pages serves `404.html` for unknown paths. Emitting a copy of the
 * built SPA shell lets client-side routes (e.g. /about) survive a hard refresh.
 */
function spaFallback(): Plugin {
  let outDir = 'dist'
  return {
    name: 'characterbuilder-spa-fallback',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const indexFile = resolve(outDir, 'index.html')
      writeFileSync(resolve(outDir, '404.html'), readFileSync(indexFile))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), spaFallback()],
  base: '/characterbuilder-3d/',
})
