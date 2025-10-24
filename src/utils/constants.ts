/**
 * Application-wide configuration constants
 */

// Batch processing interval for streaming updates (milliseconds)
export const BATCH_INTERVAL = 100

// Threshold for rebuilding RBush tree vs individual updates
export const RBUSH_REBUILD_THRESHOLD = 200

// Retry configuration for network requests
export const RETRY_CONFIG = {
  MAX_RETRIES: 3, // Maximum number of retry attempts
  INITIAL_DELAY: 100, // Initial delay in milliseconds
  MAX_DELAY: 5000, // Maximum delay in milliseconds
  BACKOFF_FACTOR: 2, // Exponential backoff multiplier
} as const

// Zoom level cutoffs for different visualization modes
export const ZOOM_LEVELS = {
  HEATMAP_MAX: 6, // Show heatmap at zoom <= 6
  CLUSTER_MIN: 7, // Show clusters at zoom 7-9
  CLUSTER_MAX: 9,
  MARKER_MIN: 10, // Show individual markers at zoom 10-12
  MARKER_MAX: 12,
  EDITABLE_MIN: 13, // Show draggable markers at zoom >= 13
} as const

// Region tracking cache configuration
export const REGION_CACHE_CONFIG = {
  MAX_REGIONS: 10, // Maximum number of loaded regions
  MAX_MARKERS: 10000, // Maximum markers in memory
  MIN_ACCESS_INTERVAL: 60000, // 1 minute (region not accessed for 1 min can be evicted)
} as const

// Overlap threshold for region loading (80%)
// If viewport has ≥80% overlap with existing region, skip fetch
export const OVERLAP_THRESHOLD = 0.8

// Prefetch trigger threshold (10% viewport movement)
// Prefetch adjacent region when user pans >10% of viewport size
export const PREFETCH_TRIGGER = 0.1

// Alaska's approximate center for initial map view
export const ALASKA_CENTER = {
  lat: 64.2008,
  lng: -149.4937,
} as const

// Default zoom level for Alaska view
export const DEFAULT_ZOOM = 8

// Species color mapping for markers (vibrant colors for better visibility)
export const SPECIES_COLORS: Record<string, string> = {
  'Reed Canarygrass': '#FF3B3B', // Daha parlak kırmızı
  'White Sweetclover': '#00D9CC', // Daha parlak turkuaz
  'Bird Vetch': '#0099FF', // Daha parlak mavi
  Elodea: '#00C853', // Daha parlak yeşil
  'Orange Hawkweed': '#FFB300', // Daha parlak sarı/turuncu
  'Spotted Knapweed': '#9C27B0', // Mor (gri yerine)
  Other: '#2196F3', // Daha parlak mavi
} as const

// Backend mode type
export type BackendMode = 'memory-mock' | 'ws-server' | 'grpc'

// Backend configuration
export const BACKEND_CONFIG = {
  // Backend mode: memory-mock (default), ws-server, or grpc
  MODE: (import.meta.env.VITE_BACKEND_MODE || 'memory-mock') as BackendMode,

  // WebSocket mock server configuration
  WS_BASE_URL: 'http://localhost:8080',
  WS_STREAM_PATH: '/stream',

  // Real gRPC endpoint (for production)
  GRPC_ENDPOINT: import.meta.env.VITE_GRPC_ENDPOINT || '',
} as const
