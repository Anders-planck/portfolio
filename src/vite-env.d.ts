/// <reference types="vite/client" />

interface ImportMetaEnv {
  // Optional: a missing value must fail in src/shared/config/env.ts.
  readonly VITE_CONVEX_URL?: string
  readonly VITE_MEDIA_ORIGIN?: string
  readonly VITE_MEDIA_UPLOAD_ORIGIN?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
