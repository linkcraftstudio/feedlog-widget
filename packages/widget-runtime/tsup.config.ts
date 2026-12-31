import { readFileSync } from 'node:fs'
import { defineConfig } from 'tsup'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }

export default defineConfig({
  entry: { widget: 'src/runtime.ts' },
  format: ['iife'],
  target: 'es2020',
  tsconfig: '../../tsconfig.json',
  dts: false,
  clean: false,
  minify: true,
  // esbuild already performs tree-shaking; skipping tsup's extra Rollup pass
  // keeps the version banner at byte 0 outside the IIFE wrapper.
  treeshake: false,
  external: [],
  banner: {
    js: `/*! @feedlog/widget v${pkg.version} */`,
  },
  define: {
    __FEEDLOG_WIDGET_VERSION__: JSON.stringify(pkg.version),
  },
  outExtension: () => ({ js: '.js' }),
})
