# @feedlog/widget

Lightweight TypeScript loader for the [FeedLog](https://github.com/linkcraftstudio/feedlog) AI support and feedback widget (~0.8 KB gzipped, zero runtime dependencies).

It validates the script URL, forwards calls and options untouched through `window.FeedLog`, and loads the hosted `widget.js` browser runtime at runtime — so UI fixes, shell updates, and new runtime options roll out without upgrading this package.

## Quick start

If you don't need npm/TypeScript imports, you can embed FeedLog with a single HTML `<script>` tag instead:

```html
<!-- FeedLog Cloud -->
<script src="https://cdn.feedlog.ai/widget.js" data-base-url="https://acme.feedlog.ai" async></script>

<!-- Self-hosted FeedLog -->
<script src="https://feedback.example.com/widget.js" data-base-url="https://feedback.example.com" async></script>
```

### Install via npm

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

By default, `feedlog.ai` and `*.feedlog.ai` workspaces load `https://cdn.feedlog.ai/widget.js`, while self-hosted and custom-domain workspaces load `${origin}/widget.js` (no external CDN requests). Pass `scriptUrl` to override the hosted script URL explicitly.

> **Upgrading from `0.4.x` (`1.0.0` CSP note)**: Your `createWidget` / `openWidget` / `closeWidget` / `updateWidget` calls remain 100% compatible. If your site enforces a strict `Content-Security-Policy` `script-src`, allow `https://cdn.feedlog.ai` (or your self-hosted FeedLog origin).

## API

All four functions return `void`, are SSR-safe no-ops on the server, and queue calls made before `widget.js` finishes loading:

| Function | Description |
| --- | --- |
| `createWidget(options)` | Initialize once per page. Subsequent calls warn and are ignored. |
| `openWidget()` | Open the widget panel without changing launcher state. |
| `closeWidget()` | Close the panel while preserving the active conversation and draft. |
| `updateWidget(options)` | Update `theme`, `locale`, `launcher`, or `zIndex` without reloading the panel. |

See the full documentation at <https://help.feedlog.ai/developers/widget>.

## License

[MIT](./LICENSE)
