// Serves playground/ (and built artifacts under /dist/*) over http so host
// pages run with a real origin. Supports `?delay=<ms>` on /dist/widget.js for
// testing asynchronous stub-queue races. Zero deps.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const playgroundRoot = join(repoRoot, 'playground')
const widgetDistRoot = join(repoRoot, 'packages', 'widget', 'dist')
const runtimeDistRoot = join(repoRoot, 'packages', 'widget-runtime', 'dist')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
}

function resolveDistFile(pathname) {
  const relPath = pathname.slice('/dist'.length)
  for (const dir of [runtimeDistRoot, widgetDistRoot]) {
    const candidate = normalize(join(dir, relPath))
    if (candidate.startsWith(dir) && existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate
    }
  }
  return null
}

export function startServer(port = Number(process.env.PORT || 5173)) {
  const server = createServer((req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`)
    let pathname = decodeURIComponent(url.pathname)
    if (pathname === '/') pathname = '/demo-host.html'

    let file = null
    if (pathname.startsWith('/dist/')) {
      file = resolveDistFile(pathname)
    }
    else {
      const candidate = normalize(join(playgroundRoot, pathname))
      if (candidate.startsWith(playgroundRoot) && existsSync(candidate) && statSync(candidate).isFile()) {
        file = candidate
      }
    }

    if (!file) {
      res.writeHead(404, { 'content-type': 'text/plain' })
      res.end('Not found')
      return
    }

    const delayMs = Math.min(10000, Math.max(0, Number(url.searchParams.get('delay') || 0)))
    const send = () => {
      res.writeHead(200, {
        'content-type': MIME[extname(file)] || 'application/octet-stream',
        'access-control-allow-origin': '*',
        'cross-origin-resource-policy': 'cross-origin',
      })
      createReadStream(file).pipe(res)
    }
    if (delayMs > 0) setTimeout(send, delayMs)
    else send()
  })
  server.listen(port, () => {
    console.log(`demo-host   → http://localhost:${port}/demo-host.html`)
    console.log(`script-host → http://localhost:${port}/script-host.html`)
    console.log(`widget.js   → http://localhost:${port}/dist/widget.js`)
    console.log(`loader.js   → http://localhost:${port}/dist/index.js`)
  })
  return server
}

// Run directly (`node scripts/serve-demo.mjs`) → just serve.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  startServer()
}
