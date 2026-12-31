import type { FeedLogGlobal, WidgetDisplayOptionsBase, WidgetOptionsBase } from '../../../shared/types'
import { resolveScriptUrl } from '../../../shared/validate'

export type {
  FeedLogCommand,
  FeedLogGlobal,
  LauncherAlignment,
  LauncherOptions,
  LauncherOptionsBase,
  LauncherPlacement,
  LauncherState,
  LooseString,
  WidgetAuth,
  WidgetAuthBase,
  WidgetDisplayOptions,
  WidgetDisplayOptionsBase,
  WidgetOptions,
  WidgetOptionsBase,
  WidgetTheme,
} from '../../../shared/types'

declare global {
  interface Window {
    FeedLog?: FeedLogGlobal
  }
}

const SCRIPT_MARKER_ATTR = 'data-feedlog-sdk'

function ensureGlobal(): FeedLogGlobal {
  if (!window.FeedLog) {
    const stub = ((...args: unknown[]) => {
      ;(stub.q = stub.q || []).push(args)
    }) as FeedLogGlobal
    stub.q = []
    window.FeedLog = stub
  }
  return window.FeedLog
}

function hasExistingScript(src: string): boolean {
  if (document.querySelector(`script[${SCRIPT_MARKER_ATTR}]`)) return true
  const scripts = document.querySelectorAll<HTMLScriptElement>('script[src]')
  for (const script of scripts) {
    if (script.src === src) return true
  }
  return false
}

function injectScript(src: string): void {
  if (window.FeedLog?.loaded) return
  if (hasExistingScript(src)) return
  const script = document.createElement('script')
  script.src = src
  script.async = true
  script.setAttribute(SCRIPT_MARKER_ATTR, '1')
  ;(document.head || document.documentElement).appendChild(script)
}

export function createWidget<T extends WidgetOptionsBase>(options: T): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return

  const existing = window.FeedLog
  if (!existing?.loaded && Array.isArray(existing?.q) && existing.q.some(entry => entry?.[0] === 'init')) {
    console.warn('[feedlog/widget] createWidget() was already called; ignoring this call')
    return
  }

  // Only validate what the loader needs to fetch widget.js (`baseUrl` and
  // optional `scriptUrl`). All other options are forwarded untouched so newer
  // hosted runtimes can add options or enum values without requiring SDK updates.
  if (!options?.baseUrl || typeof options.baseUrl !== 'string') {
    throw new TypeError('[feedlog/widget] createWidget requires a baseUrl')
  }
  const scriptUrl = resolveScriptUrl(options.baseUrl.trim(), options.scriptUrl)

  const fl = ensureGlobal()
  fl('init', options)
  injectScript(scriptUrl)
}

export function openWidget(): void {
  if (typeof window === 'undefined') return
  ensureGlobal()('open')
}

export function closeWidget(): void {
  if (typeof window === 'undefined') return
  ensureGlobal()('close')
}

export function updateWidget<T extends WidgetDisplayOptionsBase & object>(options: T): void {
  if (typeof window === 'undefined') return
  ensureGlobal()('update', options)
}
