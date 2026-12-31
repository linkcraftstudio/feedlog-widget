import { brotliCompressSync, gzipSync } from 'node:zlib'
import { readFileSync, statSync } from 'node:fs'

const files = [
  ['@feedlog/widget (index.js)', 'packages/widget/dist/index.js'],
  ['@feedlog/widget-runtime (widget.js)', 'packages/widget-runtime/dist/widget.js'],
]
const kb = (n) => `${(n / 1024).toFixed(2)} KB`

let missing = false
for (const [label, file] of files) {
  try {
    const content = readFileSync(file)
    const raw = statSync(file).size
    const gzipped = gzipSync(content).length
    const brotli = brotliCompressSync(content).length
    console.log(`${label.padEnd(36)}  ${kb(raw).padStart(9)} raw  ${kb(gzipped).padStart(9)} gzip  ${kb(brotli).padStart(9)} brotli`)
  }
  catch {
    console.error(`${file} not found — run "pnpm build" first`)
    missing = true
  }
}

if (missing) process.exit(1)
