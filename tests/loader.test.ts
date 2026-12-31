import assert from 'node:assert/strict'
import test from 'node:test'
import { closeWidget, createWidget, openWidget, updateWidget } from '../packages/widget/src/index'
import { DEFAULT_CLOUD_SCRIPT_URL, resolveScriptUrl } from '../shared/validate'
import type { FeedLogGlobal } from '../shared/types'

interface FakeScript {
  tagName: 'SCRIPT'
  src: string
  async: boolean
  attrs: Record<string, string>
  setAttribute(name: string, value: string): void
  getAttribute(name: string): string | null
}

function createFakeDom(initialScripts: FakeScript[] = []) {
  const appended: FakeScript[] = [...initialScripts]
  const win: { FeedLog?: FeedLogGlobal } = {}
  const doc = {
    head: {
      appendChild(node: FakeScript) {
        appended.push(node)
        return node
      },
    },
    documentElement: {
      appendChild(node: FakeScript) {
        appended.push(node)
        return node
      },
    },
    createElement(tag: string): FakeScript {
      assert.equal(tag, 'script')
      const attrs: Record<string, string> = {}
      return {
        tagName: 'SCRIPT',
        src: '',
        async: false,
        attrs,
        setAttribute(name: string, value: string) { attrs[name] = value },
        getAttribute(name: string) { return attrs[name] ?? null },
      }
    },
    querySelector(selector: string): FakeScript | null {
      if (selector === 'script[data-feedlog-sdk]') {
        return appended.find(s => 'data-feedlog-sdk' in s.attrs) ?? null
      }
      return null
    },
    querySelectorAll(selector: string): FakeScript[] {
      if (selector === 'script[src]') return appended.filter(s => Boolean(s.src))
      return []
    },
  }
  Object.defineProperty(globalThis, 'window', { value: win, configurable: true, writable: true })
  Object.defineProperty(globalThis, 'document', { value: doc, configurable: true, writable: true })
  return { win, doc, appended }
}

function clearGlobals() {
  Reflect.deleteProperty(globalThis, 'window')
  Reflect.deleteProperty(globalThis, 'document')
}

test('resolveScriptUrl routes feedlog.ai workspaces to public CDN and others to same origin', () => {
  assert.equal(resolveScriptUrl('https://acme.feedlog.ai'), DEFAULT_CLOUD_SCRIPT_URL)
  assert.equal(resolveScriptUrl('https://feedlog.ai/'), DEFAULT_CLOUD_SCRIPT_URL)
  assert.equal(resolveScriptUrl('https://feedback.example.com/subpath'), 'https://feedback.example.com/widget.js')
  assert.equal(resolveScriptUrl('http://localhost:3200'), 'http://localhost:3200/widget.js')
  assert.equal(resolveScriptUrl('https://acme.feedlog.ai', 'https://custom.cdn.example/w.js'), 'https://custom.cdn.example/w.js')
  assert.throws(() => resolveScriptUrl('https://acme.feedlog.ai', 'javascript:alert(1)'), TypeError)
})

test('thin loader is SSR-safe when window and document are absent', () => {
  clearGlobals()
  assert.doesNotThrow(() => {
    createWidget({ baseUrl: 'https://acme.feedlog.ai' })
    openWidget()
    closeWidget()
    updateWidget({ theme: 'dark' })
  })
})

test('createWidget validates URLs, queues callbacks and forward-compatible options, and injects one async script', () => {
  const { win, appended } = createFakeDom()
  const getToken = async () => 'jwt-token'
  const login = async () => {}
  const onUnreadChange = () => {}

  assert.throws(() => createWidget({ baseUrl: '' }), TypeError)
  assert.throws(() => createWidget({ baseUrl: 'ftp://acme.feedlog.ai' }), TypeError)
  assert.throws(() => createWidget({ baseUrl: 'https://acme.feedlog.ai', scriptUrl: 'javascript:alert(1)' }), TypeError)
  assert.equal(appended.length, 0)

  // Future runtime enum values and extension fields pass through untouched so
  // host apps do not have to upgrade @feedlog/widget when runtime adds options.
  createWidget({
    baseUrl: 'https://acme.feedlog.ai',
    auth: { getToken, login, mode: 'sso' },
    onUnreadChange,
    theme: 'high-contrast',
    launcher: { alignment: 'top-right', state: 'pill', label: 'Ask AI' },
    hideBranding: true,
  })
  updateWidget({ locale: 'zh', theme: 'system', customFlag: true })
  openWidget()
  closeWidget()
  win.FeedLog?.('showArticle', 'getting-started')

  assert.equal(appended.length, 1)
  assert.equal(appended[0]?.src, DEFAULT_CLOUD_SCRIPT_URL)
  assert.equal(appended[0]?.async, true)
  assert.equal(appended[0]?.attrs['data-feedlog-sdk'], '1')

  const queue = win.FeedLog?.q ?? []
  assert.equal(queue.length, 5)
  assert.equal(queue[0]?.[0], 'init')
  const initPayload = queue[0]?.[1] as Record<string, unknown>
  assert.equal((initPayload.auth as { getToken?: unknown })?.getToken, getToken)
  assert.equal((initPayload.auth as { login?: unknown })?.login, login)
  assert.equal(initPayload.onUnreadChange, onUnreadChange)
  assert.equal(initPayload.theme, 'high-contrast')
  assert.equal(initPayload.hideBranding, true)
  assert.deepEqual(initPayload.launcher, { alignment: 'top-right', state: 'pill', label: 'Ask AI' })
  assert.deepEqual(queue[1], ['update', { locale: 'zh', theme: 'system', customFlag: true }])
  assert.deepEqual(queue[2], ['open'])
  assert.deepEqual(queue[3], ['close'])
  assert.deepEqual(queue[4], ['showArticle', 'getting-started'])

  clearGlobals()
})

test('duplicate createWidget or pre-existing script tag never injects a second script', () => {
  const warnings: string[] = []
  const origWarn = console.warn
  console.warn = (...args: unknown[]) => warnings.push(args.map(String).join(' '))
  try {
    const { appended } = createFakeDom()
    createWidget({ baseUrl: 'https://feedback.selfhosted.dev' })
    createWidget({ baseUrl: 'https://feedback.selfhosted.dev' })
    assert.equal(appended.length, 1)
    assert.equal(appended[0]?.src, 'https://feedback.selfhosted.dev/widget.js')
    assert.equal(warnings.length, 1)
  }
  finally {
    console.warn = origWarn
    clearGlobals()
  }
})

test('reuses pre-loaded script tag and forwards straight to live window.FeedLog', () => {
  const preloaded: FakeScript = {
    tagName: 'SCRIPT',
    src: DEFAULT_CLOUD_SCRIPT_URL,
    async: true,
    attrs: {},
    setAttribute(name, value) { this.attrs[name] = value },
    getAttribute(name) { return this.attrs[name] ?? null },
  }
  const { win, appended } = createFakeDom([preloaded])
  const received: unknown[][] = []
  const live = ((...args: unknown[]) => { received.push(args) }) as FeedLogGlobal
  live.loaded = true
  win.FeedLog = live

  createWidget({ baseUrl: 'https://acme.feedlog.ai' })
  openWidget()

  assert.equal(appended.length, 1)
  assert.equal(received.length, 2)
  assert.equal(received[0]?.[0], 'init')
  assert.deepEqual(received[1], ['open'])

  clearGlobals()
})
