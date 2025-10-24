/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GOOGLE_MAPS_API_KEY: string
  readonly VITE_GOOGLE_OAUTH_CLIENT_ID: string
  readonly VITE_GOOGLE_MAP_ID: string

  // Backend configuration
  readonly VITE_BACKEND_MODE: 'memory-mock' | 'ws-server' | 'grpc'
  readonly VITE_GRPC_ENDPOINT: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
