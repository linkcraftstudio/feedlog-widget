# Publishing

Notes for maintainers releasing `@feedlog/widget` and `@feedlog/widget-runtime` from this pnpm workspace.

## Packages

| Package | Path | Artifact | When to release |
| --- | --- | --- | --- |
| `@feedlog/widget` | `packages/widget` | `dist/index.js` + `dist/index.d.ts` (~0.8 KB gzip) | Only when the loader behavior or core public TypeScript API changes. |
| `@feedlog/widget-runtime` | `packages/widget-runtime` | `dist/widget.js` (~13 KB brotli, with `/*! @feedlog/widget v<ver> */` banner & `window.FeedLog.version`) | Whenever launcher UI, styles, interactions, translations, or browser fixes change. |

Both packages inline the shared files from `shared/` at build time and publish with zero runtime dependencies.

## Pre-release checks

Run from the repository root:

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm build
pnpm size
```

Verify both `<script>` modes (`data-base-url` auto-init and `window.FeedLog` async queue) and the thin npm loader (`createWidget` / `openWidget` / `closeWidget` / `updateWidget`) against a real FeedLog instance.

## Releasing `@feedlog/widget-runtime` (most releases)

1. Bump `version` in `packages/widget-runtime/package.json` (for example `1.0.0` → `1.0.1`).
2. Build and inspect the tarball:
   ```bash
   pnpm --filter @feedlog/widget-runtime run build
   pnpm --filter @feedlog/widget-runtime pack --dry-run
   ```
3. Publish and tag:
   ```bash
   pnpm --filter @feedlog/widget-runtime publish --no-git-checks
   git tag widget-runtime@<version>
   ```

## Releasing `@feedlog/widget` (API / loader changes)

1. Bump `version` in `packages/widget/package.json`.
2. Build and inspect the tarball (confirm only `dist/index.js`, `dist/index.d.ts`, `package.json`, `README.md`, and `LICENSE` are included):
   ```bash
   pnpm --filter @feedlog/widget run build
   pnpm --filter @feedlog/widget pack --dry-run
   ```
3. Publish and tag:
   ```bash
   pnpm --filter @feedlog/widget publish --no-git-checks
   git tag widget@<version>
   ```
