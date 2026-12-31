// Regenerates the inlined SDK inside playground/demo-host.html.
//
// The demo is a single self-contained HTML file that runs without a network
// fetch for widget.js. We bundle the hosted runtime IIFE and expose a thin
// window.FeedLogWidget shim over window.FeedLog so demo-host.html exercises
// the exact same runtime path as production.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const runtimePkg = JSON.parse(readFileSync(join(root, 'packages/widget-runtime/package.json'), 'utf8'))
const htmlPath = join(root, 'playground', 'demo-host.html')
const START = '/* FEEDLOG_SDK_START */'
const END = '/* FEEDLOG_SDK_END */'

const SHIM = 'window.FeedLogWidget={createWidget:function(o){window.FeedLog("init",o)},openWidget:function(){window.FeedLog("open")},closeWidget:function(){window.FeedLog("close")},updateWidget:function(o){window.FeedLog("update",o)}};'

const outDir = mkdtempSync(join(tmpdir(), 'feedlog-demo-'))
try {
  execFileSync('npx', [
    'tsup', 'packages/widget-runtime/src/runtime.ts',
    '--format', 'iife',
    '--minify',
    '--no-config',
    `--define.__FEEDLOG_WIDGET_VERSION__=${JSON.stringify(runtimePkg.version)}`,
    '--out-dir', outDir,
  ], { cwd: root, stdio: 'inherit' })

  const sdk = `${readFileSync(join(outDir, 'runtime.global.js'), 'utf8').trim()}\n${SHIM}`
  const html = readFileSync(htmlPath, 'utf8')

  const from = html.indexOf(START)
  const to = html.indexOf(END)
  if (from === -1 || to === -1 || to < from) {
    throw new Error(`markers ${START} / ${END} not found in demo-host.html`)
  }

  const before = html.slice(0, from + START.length)
  const after = html.slice(to)
  const next = `${before}\n${sdk}\n${after}`
  writeFileSync(htmlPath, next)
  console.log(`Inlined ${sdk.length} bytes of SDK into ${htmlPath}`)
}
finally {
  rmSync(outDir, { recursive: true, force: true })
}
