# @feedlog/widget

Host-side SDK for the [FeedLog](https://github.com/linkcraftstudio/feedlog) AI support and feedback widget. Zero runtime dependencies, ESM-only, with styles isolated inside a Shadow DOM.

## Install

```bash
pnpm add @feedlog/widget
```

## Quick start

Products without user accounts can mount the widget in guest mode (enable **Guest posting** in your FeedLog workspace):

```ts
import { createWidget } from '@feedlog/widget'

createWidget({
  baseUrl: 'https://acme.feedlog.ai',
})
```

To authenticate signed-in users via FeedLog **Product SSO**, pass `auth`:

```ts
import { createWidget } from '@feedlog/widget'

createWidget({
  baseUrl: 'https://acme.feedlog.ai',
  auth: {
    getToken: async () => {
      const res = await fetch('/api/feedlog-token')
      if (!res.ok) throw new Error('Could not fetch the FeedLog token')
      return (await res.json()).token ?? null
    },
    login: () => new Promise<void>((resolve) => {
      openYourLoginModal({ onClose: resolve })
    }),
  },
  theme: 'auto',
})
```

When `auth.login()` returns a `Promise`, the SDK hides the widget until that Promise settles (including cancellation or rejection), then rechecks identity via `getToken()`. Returning `void` keeps the widget visible and rechecks identity immediately.

## Public API

All four functions return `void`. Calls on the server are safe no-ops; calls made before `createWidget()` finishes loading are queued and applied once ready. A disabled workspace renders nothing.

| Function | Description |
| --- | --- |
| `createWidget(options)` | Initialize once per page. Subsequent calls warn and are ignored. |
| `openWidget()` | Open the widget panel without changing launcher state or prompting for login. |
| `closeWidget()` | Close the panel while preserving the active conversation and draft. |
| `updateWidget(options)` | Update `theme`, `locale`, `launcher`, or `zIndex` without reloading the panel. |

### `WidgetOptions`

| Option | Type | Description |
| --- | --- | --- |
| `baseUrl` | `string` | Required FeedLog workspace URL. |
| `auth` | `WidgetAuth` | Optional host authentication (`getToken`, optional `login`). |
| `theme` | `'light' \| 'dark' \| 'auto'` | Color scheme; defaults to `'auto'` (follows OS preference). |
| `locale` | `string` | `'auto'` (default, follows browser) or any BCP-47 language tag. |
| `launcher` | `LauncherOptions` | Optional placement and visibility overrides. |
| `zIndex` | `number` | Stacking order (`0`–`2147483647`); defaults to `40`. |
| `embedPath` | `string` | Same-origin path for the embed page; defaults to `'/widget/embed'`. |
| `onUnreadChange` | `(count: number) => void` | Callback invoked when the unread count changes. |

`baseUrl`, `auth`, `embedPath`, and `onUnreadChange` are initialization-only.

### `LauncherOptions`

| Field | Values | Description |
| --- | --- | --- |
| `alignment` | `'left' \| 'right'` | Screen side; falls back to workspace dashboard setting (default `'right'`). |
| `bottomOffset` | non-negative safe integer | Distance from the bottom edge in CSS pixels (default `20`). |
| `sideOffset` | non-negative safe integer | Distance from the side edge in CSS pixels (default `20`). |
| `state` | `'button' \| 'tab' \| 'hidden'` | Show the floating button, edge Help tab, or hide the launcher. |

## Common usage

### Custom entry button

Hide the default floating launcher and open the panel from your own UI:

```ts
import { createWidget, openWidget } from '@feedlog/widget'

createWidget({
  baseUrl: 'https://acme.feedlog.ai',
  launcher: { state: 'hidden' },
})

document.querySelector('#help')?.addEventListener('click', openWidget)
```

### Runtime display updates

`updateWidget()` merges provided fields (including individual fields inside `launcher`) without reloading the active conversation or modifying workspace dashboard settings. Invalid values throw `TypeError`.

```ts
import { closeWidget, updateWidget } from '@feedlog/widget'

updateWidget({ theme: 'dark' })
updateWidget({ locale: 'zh' })
updateWidget({ zIndex: 60 })
updateWidget({ launcher: { alignment: 'left', bottomOffset: 80 } })
updateWidget({ launcher: { state: 'tab' } })

// Close the panel when opening a host dialog; control launcher visibility separately.
closeWidget()
```

### Language

The SDK shell localizes across 12 built-in languages (`en`, `zh`, `zh-TW`, `ja`, `ko`, `es`, `fr`, `de`, `pt`, `ru`, `it`, `vi`) and falls back to English for other tags, while forwarding any supplied language tag verbatim to the hosted embed page.

## Authentication (Product SSO)

`auth.getToken()` should return a short-lived HS256 JWT signed on **your backend** using the SSO secret from **Developer → SSO** in FeedLog, or `null` when signed out. Never expose the SSO secret in browser code. Throw on transient network errors so the SDK does not sign the visitor out.

| Claim | Required | Description |
| --- | --- | --- |
| `email` | Yes | Unique customer identity key. |
| `exp` | Yes | Expiration timestamp (at most 24 hours; 1 hour recommended). |
| `name` | No | Display name. |
| `picture` | No | Avatar URL. |

## Behavior & privacy notes

- **Launcher & layout**: Visitors can drag the launcher to reposition it, and collapse or hide it according to your workspace closing policy. Dragged position and collapsed state persist per browser tab (`sessionStorage`); hiding applies to the current page load only. Panel placement adapts automatically to desktop and mobile viewports.
- **Page context**: When sending a message, the SDK shares only the current page pathname, `document.title`, and `<meta name="description">` with the FeedLog Agent to improve answer relevance. Query parameters, URL fragments, and page content are never collected.
- **Browser support**: Current evergreen browsers (Chrome, Firefox, Safari, Edge) supporting ES2020, Shadow DOM, `fetch`, and Web Storage.

## TypeScript

Type declarations are bundled with the package. Root exports include `WidgetOptions`, `WidgetDisplayOptions`, `LauncherOptions`, `LauncherPlacement`, `LauncherState`, `WidgetAuth`, and `WidgetTheme`.

## Development

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm build        # dist/index.js + dist/index.d.ts
pnpm size         # report bundle size
pnpm demo         # serve local playground against a FeedLog instance
```

## License

[MIT](./LICENSE)
