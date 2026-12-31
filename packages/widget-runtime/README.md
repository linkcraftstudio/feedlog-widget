# @feedlog/widget-runtime

> **Looking to embed FeedLog in your website or app?**
> You do **not** need to install this package directly. Add the hosted `<script>` tag or install the lightweight client loader [`@feedlog/widget`](https://www.npmjs.com/package/@feedlog/widget). See <https://help.feedlog.ai/developers/widget>.

This package distributes the standalone browser IIFE bundle (`dist/widget.js`) consumed by:

- **Self-hosted FeedLog servers** (`linkcraftstudio/feedlog`), which ship `@feedlog/widget-runtime/widget.js` as a static asset at `/widget.js` with zero external CDN dependencies.
- **Static or CDN hosts**, which serve the published `dist/widget.js` bundle over HTTPS.

## Exported asset

```js
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const bundlePath = require.resolve('@feedlog/widget-runtime/widget.js')
```

The bundle embeds its version in the first-line banner (`/*! @feedlog/widget v<version> */`) and exposes read-only `window.FeedLog.version` at runtime.

## License

[MIT](./LICENSE)
