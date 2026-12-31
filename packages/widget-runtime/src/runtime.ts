import { installRuntime } from './runtime-core'

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  // Read document.currentScript synchronously at top level; async callbacks
  // see null here.
  installRuntime(window, document, document.currentScript)
}
