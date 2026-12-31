# @feedlog/widget

Host-side SDK and hosted browser runtime for the [FeedLog](https://github.com/linkcraftstudio/feedlog) AI support and feedback widget. Zero runtime dependencies, with styles isolated inside a Shadow DOM.

## Quick start (hosted `<script>` — recommended)

### Guest mode (one line)

Products without user accounts can drop in a single `<script>` tag (enable **Guest posting** in your FeedLog workspace):

```html
<!-- FeedLog Cloud -->
<script
  src="https://cdn.feedlog.ai/widget.js"
  data-base-url="https://acme.feedlog.ai"
  async
></script>

<!-- Self-hosted FeedLog -->
<script
  src="https://feedback.example.com/widget.js"
  data-base-url="https://feedback.example.com"
  async
></script>
```

Optional declarative attributes:

| Attribute | Values | Description |
| --- | --- | --- |
| `data-base-url` | URL (required for auto-init) | Your FeedLog workspace URL. |
| `data-theme` | `auto` \| `light` \| `dark` | Color scheme (default `auto`). |
| `data-locale` | `auto` or BCP-47 tag | UI language tag (default `auto`). |
| `data-z-index` | `0`–`2147483647` | Stacking order (default `40`). |
| `data-launcher` | `button` \| `tab` \| `hidden` | Initial launcher state. |

### Signed-in users (Product SSO) and runtime controls

Omit `data-base-url` from the `<script>` tag and use the async `window.FeedLog` command queue so calls work even before `widget.js` finishes downloading:

```html
<script>
  window.FeedLog = window.FeedLog || function () { (window.FeedLog.q = window.FeedLog.q || []).push(arguments); };
</script>
<script src="https://cdn.feedlog.ai/widget.js" async></script>
<script>
  FeedLog('init', {
    baseUrl: 'https://acme.feedlog.ai',
    auth: {
      getToken: async () => {
        const res = await fetch('/api/feedlog-token');
        if (res.status === 401) return null;
        if (!res.ok) throw new Error('Could not fetch the FeedLog token');
        return (await res.json()).token ?? null;
      },
      login: () => new Promise((resolve) => {
        openYourLoginModal({ onClose: resolve });
      }),
    },
    theme: 'auto',
  });
</script>
```

Commands map 1:1 to the npm API:

- `FeedLog('init', options)`
- `FeedLog('open')`
- `FeedLog('close')`
- `FeedLog('update', options)`

## Install via npm (thin typed loader)

For TypeScript projects that prefer module imports, install `@feedlog/widget`. The npm entry (`dist/index.js`, ~0.8 KB gzip) is a thin loader that validates `baseUrl`/`scriptUrl`, forwards all options untouched through `window.FeedLog`, and loads the hosted `widget.js` automatically — so UI, shell, and option updates roll out without future npm upgrades.

```bash
pnpm add @feedlog/widget
```

```ts
import { createWidget, openWidget, closeWidget, updateWidget } from '@feedlog/widget'

createWidget({
  baseUrl: 'https://acme.feedlog.ai',
  theme: 'auto',
})
```

By default, `feedlog.ai` and `*.feedlog.ai` workspaces load `https://cdn.feedlog.ai/widget.js`, while self-hosted and custom-domain workspaces load `${origin}/widget.js` (no external CDN requests). Pass `scriptUrl` to override the script URL explicitly.

> **CSP note**: If your site enforces a strict `Content-Security-Policy` `script-src`, allow `https://cdn.feedlog.ai` (or your self-hosted FeedLog origin).

## Public API

All four functions return `void`. Calls on the server are safe no-ops; calls made before `widget.js` finishes loading are queued and replayed in order. A disabled workspace renders nothing.

| Function | Global command | Description |
| --- | --- | --- |
| `createWidget(options)` | `FeedLog('init', options)` | Initialize once per page. Subsequent calls warn and are ignored. |
| `openWidget()` | `FeedLog('open')` | Open the widget panel without changing launcher state or prompting for login. |
| `closeWidget()` | `FeedLog('close')` | Close the panel while preserving the active conversation and draft. |
| `updateWidget(options)` | `FeedLog('update', options)` | Update `theme`, `locale`, `launcher`, or `zIndex` without reloading the panel. |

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
| `scriptUrl` | `string` | Optional override URL for the hosted `widget.js` runtime. |
| `onUnreadChange` | `(count: number) => void` | Callback invoked when the unread count changes. |

`baseUrl`, `auth`, `embedPath`, `scriptUrl`, and `onUnreadChange` are initialization-only.

### `LauncherOptions`

| Field | Values | Description |
| --- | --- | --- |
| `alignment` | `'left' \| 'right'` | Screen side; falls back to workspace dashboard setting (default `'right'`). |
| `bottomOffset` | non-negative safe integer | Distance from the bottom edge in CSS pixels (default `20`). |
| `sideOffset` | non-negative safe integer | Distance from the side edge in CSS pixels (default `20`). |
| `state` | `'button' \| 'tab' \| 'hidden'` | Show the floating button, edge Help tab, or hide the launcher. |

### Configuration precedence

From highest to lowest:

1. Runtime `updateWidget(options)` / `FeedLog('update', options)` (including calls queued before `widget.js` loads).
2. Programmatic `createWidget(options)` / `FeedLog('init', options)` (takes precedence over `<script data-base-url>` if both are present).
3. Declarative `<script data-*>` attributes.
4. Workspace dashboard defaults and built-in SDK defaults.

## Packages

This repository is a pnpm workspace publishing two zero-dependency packages with independent release cycles:

| Package | Directory | Purpose |
| --- | --- | --- |
| [`@feedlog/widget`](./packages/widget) | `packages/widget` | Thin TypeScript/ESM client loader (~0.8 KB gzip) for host applications. Rarely needs updates once on `1.x`. |
| [`@feedlog/widget-runtime`](./packages/widget-runtime) | `packages/widget-runtime` | Standalone hosted browser IIFE bundle (`dist/widget.js`, ~13 KB brotli) consumed by FeedLog OSS (`GET /widget.js`) and CDN deployments. |

## Development

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm build        # builds @feedlog/widget and @feedlog/widget-runtime
pnpm size         # reports raw/gzip/brotli sizes for both artifacts
pnpm demo         # serves demo-host.html, script-host.html, /dist/widget.js, and /dist/index.js
```

## License

[MIT](./LICENSE)
