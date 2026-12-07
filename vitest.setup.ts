type JsdomGlobal = typeof globalThis & {
  jsdom?: {
    window?: Window
  }
}

/**
 * Node v26+ exposes `globalThis.localStorage` and `globalThis.sessionStorage` as
 * accessors returning `undefined` unless `--localstorage-file` is passed.
 * Vitest's `populateGlobal` skips keys already present on `globalThis` that are
 * not in its allowlist, leaving `window.localStorage` undefined in jsdom tests.
 * Re-attaching jsdom's genuine `Storage` instances preserves `Storage.prototype`
 * spies and avoids touching Node's experimental getter.
 */
const jsdomWindow = (globalThis as JsdomGlobal).jsdom?.window

if (jsdomWindow) {
  for (const key of ["localStorage", "sessionStorage"] as const) {
    const storage = jsdomWindow[key]
    if (storage) {
      Object.defineProperty(globalThis, key, {
        value: storage,
        writable: true,
        configurable: true,
        enumerable: true,
      })
    }
  }
}

if (typeof window !== "undefined" && typeof window.matchMedia !== "function") {
  Object.defineProperty(window, "matchMedia", {
    value: (query: string): MediaQueryList => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
    writable: true,
    configurable: true,
    enumerable: true,
  })
}
