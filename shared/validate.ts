import { validateDisplay } from './display'
import type { WidgetOptionsBase } from './types'

export const DEFAULT_CLOUD_SCRIPT_URL = 'https://cdn.feedlog.ai/widget.js'

export interface NormalizedInitOptions extends WidgetOptionsBase {
  baseUrl: string
  origin: string
  theme: NonNullable<WidgetOptionsBase['theme']>
  embedPath: string
}

function parseHttpUrl(raw: string, fieldName: string): URL {
  let parsed: URL
  try {
    parsed = new URL(raw)
  }
  catch {
    throw new TypeError(`[feedlog/widget] ${fieldName} is not a valid URL: ${raw}`)
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new TypeError(`[feedlog/widget] ${fieldName} must use http or https: ${raw}`)
  }
  return parsed
}

export function validateScriptUrl(url: string): string {
  if (typeof url !== 'string' || !url.trim()) {
    throw new TypeError('[feedlog/widget] scriptUrl must be a non-empty http(s) URL')
  }
  return parseHttpUrl(url.trim(), 'scriptUrl').href
}

/**
 * Workspaces hosted on `feedlog.ai` load the runtime from FeedLog's public CDN;
 * self-hosted and custom-domain workspaces load from their own origin
 * (`${origin}/widget.js`) so they have no external CDN dependency.
 */
export function resolveScriptUrl(baseUrl: string, scriptUrl?: string): string {
  if (scriptUrl !== undefined) return validateScriptUrl(scriptUrl)
  const parsed = parseHttpUrl(baseUrl, 'baseUrl')
  const host = parsed.hostname.toLowerCase()
  if (host === 'feedlog.ai' || host.endsWith('.feedlog.ai')) {
    return DEFAULT_CLOUD_SCRIPT_URL
  }
  return `${parsed.origin}/widget.js`
}

export function normalizeInitOptions(options: WidgetOptionsBase): NormalizedInitOptions {
  if (!options?.baseUrl || typeof options.baseUrl !== 'string') {
    throw new TypeError('[feedlog/widget] createWidget requires a baseUrl')
  }
  // Absent is fine — the widget then runs guest-only. Present but malformed is
  // not: that is a wiring mistake worth failing loudly on.
  if (options.auth !== undefined && typeof options.auth?.getToken !== 'function') {
    throw new TypeError('[feedlog/widget] auth.getToken must be a function')
  }
  if (options.scriptUrl !== undefined) {
    validateScriptUrl(options.scriptUrl)
  }
  validateDisplay(options)

  const baseUrl = options.baseUrl.trim().replace(/\/+$/, '')
  const origin = parseHttpUrl(baseUrl, 'baseUrl').origin

  // A leading-slash, same-origin path only — reject anything that could point
  // the iframe at another origin (`//evil.com`, `https://…`).
  const rawPath = options.embedPath ?? '/widget/embed'
  const embedPath = (typeof rawPath === 'string' && rawPath.startsWith('/') && !rawPath.startsWith('//'))
    ? rawPath
    : '/widget/embed'

  return {
    ...options,
    baseUrl,
    origin,
    auth: options.auth,
    theme: options.theme ?? 'auto',
    embedPath,
  }
}
