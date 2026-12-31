import assert from 'node:assert/strict'
import { setImmediate } from 'node:timers/promises'
import test from 'node:test'
import { installRuntime, parseScriptDataset, type RuntimeWindowLike } from '../packages/widget-runtime/src/runtime-core'
import type { BootOptions, Widget } from '../packages/widget-runtime/src/widget'
import type { FeedLogGlobal, WidgetDisplayOptions } from '../shared/types'

function createFakeWidget() {
  const calls: string[] = []
  const updates: WidgetDisplayOptions[] = []
  let startedWith: boolean | undefined
  const instance = {
    update(options: WidgetDisplayOptions) { updates.push(options); calls.push('update') },
    start(initialOpen?: boolean) { startedWith = initialOpen; calls.push('start') },
    open() { calls.push('open') },
    close() { calls.push('close') },
  } as unknown as Widget
  return { instance, calls, updates, getStartedWith: () => startedWith }
}

test('parseScriptDataset reads valid data-* attributes and leniently warns on bad optional values', () => {
  const warnings: string[] = []
  const errors: string[] = []
  const origWarn = console.warn
  const origError = console.error
  console.warn = (...a: unknown[]) => warnings.push(a.map(String).join(' '))
  console.error = (...a: unknown[]) => errors.push(a.map(String).join(' '))
  try {
    assert.deepEqual(parseScriptDataset({
      baseUrl: 'https://acme.feedlog.ai/',
      theme: 'dark',
      locale: 'ja',
      zIndex: '120',
      launcher: 'tab',
    }), {
      baseUrl: 'https://acme.feedlog.ai',
      theme: 'dark',
      locale: 'ja',
      zIndex: 120,
      launcher: { state: 'tab' },
    })

    const partial = parseScriptDataset({
      baseUrl: 'https://acme.feedlog.ai',
      theme: 'neon',
      zIndex: '-5',
      launcher: 'floating',
      locale: 'x'.repeat(101),
    })
    assert.deepEqual(partial, { baseUrl: 'https://acme.feedlog.ai' })
    assert.equal(warnings.length, 4)

    assert.equal(parseScriptDataset({ baseUrl: 'javascript:alert(1)' }), null)
    assert.equal(errors.length, 1)
  }
  finally {
    console.warn = origWarn
    console.error = origError
  }
})

test('auto-mounts from data-base-url and replays pre-queued update/open on top of attributes', async () => {
  const win: RuntimeWindowLike = {}
  const stub = (function () {
    const fn: FeedLogGlobal = function () {
      // Simulate classic inline snippet pushing IArguments (array-like, not Array).
      ;(fn.q = fn.q || []).push(arguments)
    } as FeedLogGlobal
    return fn
  })()
  win.FeedLog = stub
  win.FeedLog('update', { theme: 'light', locale: 'zh' })
  win.FeedLog('open')

  const booted: BootOptions[] = []
  const fake = createFakeWidget()
  installRuntime(
    win,
    {},
    { dataset: { baseUrl: 'https://acme.feedlog.ai', theme: 'dark', zIndex: '99' } },
    async (opts) => { booted.push(opts); return fake.instance },
  )
  await setImmediate()

  assert.equal(win.FeedLog?.loaded, true)
  assert.equal(typeof win.FeedLog?.version, 'string')
  assert.ok((win.FeedLog?.version?.length ?? 0) > 0)
  assert.throws(() => {
    ;(win.FeedLog as { version?: string }).version = 'mutated'
  }, TypeError)
  assert.equal(booted.length, 1)
  assert.equal(booted[0]?.baseUrl, 'https://acme.feedlog.ai')
  assert.equal(booted[0]?.theme, 'dark')
  assert.equal(booted[0]?.zIndex, 99)
  assert.deepEqual(fake.updates[0], { theme: 'light', locale: 'zh', zIndex: undefined, launcher: {} })
  assert.equal(fake.getStartedWith(), true)
})

test('explicit queued FeedLog("init", ...) takes precedence over data-base-url and warns', async () => {
  const warnings: string[] = []
  const origWarn = console.warn
  console.warn = (...a: unknown[]) => warnings.push(a.map(String).join(' '))
  try {
    const win: RuntimeWindowLike = {}
    const getToken = async () => 'signed-jwt'
    const stub: FeedLogGlobal = ((...args: unknown[]) => {
      ;(stub.q = stub.q || []).push(args)
    }) as FeedLogGlobal
    win.FeedLog = stub
    win.FeedLog('init', { baseUrl: 'https://sso.feedlog.ai', auth: { getToken } })

    const booted: BootOptions[] = []
    const fake = createFakeWidget()
    installRuntime(
      win,
      {},
      { dataset: { baseUrl: 'https://guest.feedlog.ai' } },
      async (opts) => { booted.push(opts); return fake.instance },
    )
    await setImmediate()

    assert.equal(booted.length, 1)
    assert.equal(booted[0]?.baseUrl, 'https://sso.feedlog.ai')
    assert.equal(booted[0]?.auth?.getToken, getToken)
    assert.equal(warnings.length, 1)
  }
  finally {
    console.warn = origWarn
  }
})

test('without data-base-url, waits for explicit FeedLog("init", ...) and ignores duplicate loads/inits', async () => {
  const warnings: string[] = []
  const origWarn = console.warn
  console.warn = (...a: unknown[]) => warnings.push(a.map(String).join(' '))
  try {
    const win: RuntimeWindowLike = {}
    const booted: BootOptions[] = []
    const fake = createFakeWidget()
    const bootFn = async (opts: BootOptions) => { booted.push(opts); return fake.instance }

    installRuntime(win, {}, null, bootFn)
    assert.equal(booted.length, 0)

    // Second runtime execution is ignored cleanly.
    installRuntime(win, {}, { dataset: { baseUrl: 'https://ignored.feedlog.ai' } }, bootFn)
    assert.equal(booted.length, 0)

    win.FeedLog?.('init', { baseUrl: 'https://acme.feedlog.ai' })
    win.FeedLog?.('init', { baseUrl: 'https://other.feedlog.ai' })
    await setImmediate()

    assert.equal(booted.length, 1)
    assert.equal(booted[0]?.baseUrl, 'https://acme.feedlog.ai')
    assert.equal(warnings.length, 1)
  }
  finally {
    console.warn = origWarn
  }
})

test('falls back to querySelector when currentScript is null', async () => {
  const win: RuntimeWindowLike = {}
  const booted: BootOptions[] = []
  const fake = createFakeWidget()
  installRuntime(
    win,
    { querySelector: () => ({ dataset: { baseUrl: 'https://fallback.example.com' } }) },
    null,
    async (opts) => { booted.push(opts); return fake.instance },
  )
  await setImmediate()

  assert.equal(booted.length, 1)
  assert.equal(booted[0]?.baseUrl, 'https://fallback.example.com')
})
