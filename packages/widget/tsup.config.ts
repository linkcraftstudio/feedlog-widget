import { defineConfig } from 'tsup'

export default defineConfig({
  entry: { index: 'src/index.ts' },
  format: ['esm'],
  target: 'es2020',
  tsconfig: '../../tsconfig.json',
  dts: true,
  clean: false,
  minify: true,
  treeshake: true,
  // Inline shared validation/types so the published package stays zero-dependency.
  external: [],
  outExtension: () => ({ js: '.js' }),
})
