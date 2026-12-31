import { mergeDisplay, validateDisplay } from '../../../shared/display'
import type { FeedLogGlobal, FeedLogQueueEntry, LauncherState, WidgetDisplayOptionsBase, WidgetOptionsBase, WidgetTheme } from '../../../shared/types'
import { normalizeInitOptions } from '../../../shared/validate'
import { boot, type BootOptions, type Widget } from './widget'

// Replaced at bundle time by tsup/esbuild `define` with package.json's version.
declare const __FEEDLOG_WIDGET_VERSION__: string | undefined
const RUNTIME_VERSION = typeof __FEEDLOG_WIDGET_VERSION__ === 'string' ? __FEEDLOG_WIDGET_VERSION__ : 'dev'

export interface ScriptDatasetLike {
  baseUrl?: string
  theme?: string
  locale?: string
  zIndex?: string
  launcher?: string
}

export interface ScriptElementLike {
  dataset?: ScriptDatasetLike
}

export interface RuntimeWindowLike {
  FeedLog?: FeedLogGlobal
}

export interface RuntimeDocumentLike {
  querySelector?: (selector: string) => ScriptElementLike | null
}

const VALID_THEMES = new Set<WidgetTheme>(['auto', 'light', 'dark'])
const VALID_LAUNCHER_STATES = new Set<LauncherState>(['button', 'tab', 'hidden'])
const INTEGER_RE = /^\d+$/

/**
 * Parses declarative `data-*` attributes from `<script>` leniently so a typo in
 * an optional HTML attribute warns and falls back rather than breaking the host
 * page. `data-base-url` itself must still be a valid http(s) URL.
 */
export function parseScriptDataset(dataset: ScriptDatasetLike): WidgetOptionsBase | null {
  const rawBaseUrl = dataset.baseUrl?.trim()
  if (!rawBaseUrl) return null

  let parsedBase: URL
  try {
    parsedBase = new URL(rawBaseUrl)
    if (parsedBase.protocol !== 'http:' && parsedBase.protocol !== 'https:') {
      throw new Error('unsupported protocol')
    }
  }
  catch {
    console.error(`[feedlog/widget] data-base-url is not a valid http(s) URL: ${rawBaseUrl}`)
    return null
  }

  const options: WidgetOptionsBase = {
    baseUrl: rawBaseUrl.replace(/\/+$/, ''),
  }

  if (dataset.theme !== undefined && dataset.theme.trim() !== '') {
    const theme = dataset.theme.trim() as WidgetTheme
    if (VALID_THEMES.has(theme)) options.theme = theme
    else console.warn(`[feedlog/widget] ignoring invalid data-theme: ${dataset.theme}`)
  }

  if (dataset.locale !== undefined && dataset.locale.trim() !== '') {
    const locale = dataset.locale.trim()
    if (locale.length <= 100) options.locale = locale
    else console.warn('[feedlog/widget] ignoring data-locale longer than 100 chars')
  }

  if (dataset.zIndex !== undefined && dataset.zIndex.trim() !== '') {
    const rawZ = dataset.zIndex.trim()
    const zIndex = INTEGER_RE.test(rawZ) ? Number(rawZ) : NaN
    if (Number.isInteger(zIndex) && zIndex >= 0 && zIndex <= 2147483647) {
      options.zIndex = zIndex
    }
    else {
      console.warn(`[feedlog/widget] ignoring invalid data-z-index: ${dataset.zIndex}`)
    }
  }

  if (dataset.launcher !== undefined && dataset.launcher.trim() !== '') {
    const state = dataset.launcher.trim() as LauncherState
    if (VALID_LAUNCHER_STATES.has(state)) options.launcher = { state }
    else console.warn(`[feedlog/widget] ignoring invalid data-launcher: ${dataset.launcher}`)
  }

  return options
}

function findDeclarativeScript(doc: RuntimeDocumentLike, currentScript: ScriptElementLike | null | undefined): ScriptElementLike | null {
  if (currentScript?.dataset?.baseUrl?.trim()) return currentScript
  return doc.querySelector?.('script[data-base-url][data-feedlog-sdk], script[data-base-url][src*="widget.js"]') ?? null
}

function readQueue(existing: FeedLogGlobal | undefined): FeedLogQueueEntry[] {
  if (!existing || !Array.isArray(existing.q)) return []
  return [...existing.q]
}

export function installRuntime(
  win: RuntimeWindowLike,
  doc: RuntimeDocumentLike,
  currentScript: ScriptElementLike | null | undefined,
  bootFn: (options: BootOptions) => Promise<Widget | null> = boot,
): void {
  if (win.FeedLog?.loaded) return

  const queued = readQueue(win.FeedLog)
  const attrScript = findDeclarativeScript(doc, currentScript)

  let created = false
  let widget: Widget | null = null
  let pendingOpen: boolean | undefined
  let pendingDisplay: WidgetDisplayOptionsBase = {}

  const handleInit = (options: WidgetOptionsBase): void => {
    if (created) {
      console.warn('[feedlog/widget] createWidget() was already called; ignoring this call')
      return
    }
    const normalized = normalizeInitOptions(options)
    created = true
    void bootFn(normalized).then((instance) => {
      if (!instance) return
      widget = instance
      widget.update(pendingDisplay)
      widget.start(pendingOpen)
    })
  }

  const handleOpen = (): void => {
    pendingOpen = true
    void widget?.open()
  }

  const handleClose = (): void => {
    pendingOpen = false
    widget?.close()
  }

  const handleUpdate = (options: WidgetDisplayOptionsBase): void => {
    validateDisplay(options)
    pendingDisplay = mergeDisplay(pendingDisplay, options)
    widget?.update(options)
  }

  const dispatch = ((...args: unknown[]) => {
    const command = args[0]
    if (command === 'init') {
      handleInit(args[1] as WidgetOptionsBase)
      return
    }
    if (command === 'open') {
      handleOpen()
      return
    }
    if (command === 'close') {
      handleClose()
      return
    }
    if (command === 'update') {
      handleUpdate(args[1] as WidgetDisplayOptionsBase)
      return
    }
    console.warn(`[feedlog/widget] unknown command: ${String(command)}`)
  }) as FeedLogGlobal
  dispatch.loaded = true
  Object.defineProperty(dispatch, 'version', {
    value: RUNTIME_VERSION,
    enumerable: true,
    writable: false,
    configurable: false,
  })
  win.FeedLog = dispatch

  const replay = (entries: FeedLogQueueEntry[]): void => {
    for (const entry of entries) {
      if (!entry || typeof entry.length !== 'number' || entry.length === 0) continue
      const [command, ...rest] = Array.from(entry)
      try {
        ;(dispatch as (...args: unknown[]) => void)(command, ...rest)
      }
      catch (error) {
        console.error('[feedlog/widget] failed to replay queued command', error)
      }
    }
  }

  const hasQueuedInit = queued.some(entry => entry?.[0] === 'init')
  const hasAttrBaseUrl = Boolean(attrScript?.dataset?.baseUrl?.trim())

  if (hasAttrBaseUrl && hasQueuedInit) {
    // Programmatic init can carry auth callbacks that HTML attributes cannot
    // express, so it always takes precedence over declarative data-base-url.
    console.warn('[feedlog/widget] ignoring data-base-url on <script> because init was already queued via FeedLog("init", ...)')
    replay(queued)
    return
  }

  if (hasAttrBaseUrl && attrScript?.dataset) {
    const autoOptions = parseScriptDataset(attrScript.dataset)
    if (autoOptions) handleInit(autoOptions)
  }

  replay(queued)
}
