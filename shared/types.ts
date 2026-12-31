/**
 * Preserves IDE autocomplete for known string values while still accepting
 * future values added by newer hosted `widget.js` runtimes without requiring
 * host applications to upgrade `@feedlog/widget`.
 */
export type LooseString<T extends string> = T | (string & {})

export interface WidgetAuthBase {
  /**
   * Returns a JWT signed by the host's backend with the org's SSO secret, or
   * `null` when nobody is signed in. Throwing signals a temporary failure —
   * the SDK surfaces a retryable error instead of treating it as signed out.
   */
  getToken: () => Promise<string | null>
  /**
   * A Promise settles when the host UI exits, including cancellation.
   * Void callbacks keep the widget visible for compatibility.
   * Success is judged by the next getToken(), so cancellation also completes.
   */
  login?: () => void | Promise<void>
}

export type WidgetAuth = WidgetAuthBase & {
  [key: string]: unknown
}

export type WidgetTheme = LooseString<'light' | 'dark' | 'auto'>
export type LauncherState = LooseString<'button' | 'tab' | 'hidden'>
export type LauncherAlignment = LooseString<'left' | 'right'>
export type LauncherCloseBehavior = 'none' | 'collapse' | 'hide'

export interface LauncherPlacement {
  alignment: LauncherAlignment
  bottomOffset: number
  sideOffset: number
}

/** Strict placement resolved by the runtime for layout calculations. */
export interface ResolvedLauncherPlacement {
  alignment: 'left' | 'right'
  bottomOffset: number
  sideOffset: number
}

export interface LauncherOptionsBase extends Partial<LauncherPlacement> {
  state?: LauncherState
}

export type LauncherOptions = LauncherOptionsBase & {
  [key: string]: unknown
}

export interface WidgetDisplayOptionsBase {
  /** Explicit fields override dashboard defaults on desktop and mobile. */
  launcher?: LauncherOptionsBase
  zIndex?: number
  theme?: WidgetTheme
  /** UI language tag (forwarded verbatim to the embed iframe), or `auto` (default). */
  locale?: string
}

export type WidgetDisplayOptions = WidgetDisplayOptionsBase & {
  launcher?: LauncherOptions
  [key: string]: unknown
}

export interface WidgetOptionsBase extends WidgetDisplayOptionsBase {
  /** FeedLog org address, e.g. `https://acme.feedlog.ai`. */
  baseUrl: string
  /**
   * How the host tells FeedLog who the visitor is. Optional: leave it out and
   * the widget runs without a host identity, which works when the org allows
   * guest posting — the embed page mints its own guest on the first message.
   * Products with no user system of their own can integrate with baseUrl alone.
   */
  auth?: WidgetAuthBase
  /**
   * Path of the hosted embed page the widget loads in its iframe. Defaults to
   * `/widget/embed`. Advanced/debug escape hatch — point it at a preview or
   * demo build without changing `baseUrl`. Must be a same-origin absolute path.
   */
  embedPath?: string
  /**
   * Override URL for the hosted `widget.js` runtime script. Optional: when
   * omitted, `*.feedlog.ai` workspaces load from `https://cdn.feedlog.ai/widget.js`
   * and self-hosted / custom-domain workspaces load from `${origin}/widget.js`.
   */
  scriptUrl?: string
  /** Allows a custom host help entry to display unread messages. */
  onUnreadChange?: (count: number) => void
}

export type WidgetOptions = WidgetOptionsBase & {
  launcher?: LauncherOptions
  auth?: WidgetAuth
  [key: string]: unknown
}

export type FeedLogCommand =
  | ['init', WidgetOptionsBase]
  | ['open']
  | ['close']
  | ['update', WidgetDisplayOptionsBase]
  | [command: string, ...args: unknown[]]

/** Accepts both typed tuples and `IArguments` pushed by the inline stub snippet. */
export type FeedLogQueueEntry = ArrayLike<unknown>

export interface FeedLogGlobal {
  <T extends WidgetOptionsBase>(command: 'init', options: T): void
  (command: 'open'): void
  (command: 'close'): void
  <T extends WidgetDisplayOptionsBase & object>(command: 'update', options: T): void
  (command: string, ...args: unknown[]): void
  q?: FeedLogQueueEntry[]
  loaded?: boolean
  readonly version?: string
}

export interface WidgetConfig {
  enabled: boolean
  branding: {
    /** Final value computed server-side — the SDK never does color math. */
    primary: string
    primaryForeground: string
  }
  launcher: ResolvedLauncherPlacement & { closeBehavior: LauncherCloseBehavior }
}

export interface ExchangeResponse {
  token: string
  expiresAt: string
  user: {
    id: string
    email: string
    name: string
    image: string | null
  }
}

/** A better-auth session token plus the identity it belongs to. */
export interface Session {
  email: string
  token: string
  expiresAt: string
}

export type AuthReason = 'user' | 'expired'

/** Requests and events from the trusted FeedLog frame. */
export type InboundMessage =
  | { v: 1, type: 'ready', payload?: { capabilities?: { resumeState?: boolean, theme?: boolean, locale?: boolean } } }
  | { v: 1, type: 'auth-requested', payload?: { reason?: AuthReason } }
  | { v: 1, type: 'unread', payload?: { count?: number } }
  | { v: 1, type: 'navigate', payload?: { to?: string, slug?: string } }
  | { v: 1, type: 'close-request' }
  | { v: 1, type: 'page-context-request', payload?: { requestId?: string } }
  | { v: 1, type: 'resume-state', payload?: { requestId?: string, state?: unknown } }
