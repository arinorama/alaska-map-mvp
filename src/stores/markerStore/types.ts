import RBush from 'rbush'
import type { Marker, Bounds } from '@/types/marker'
import type { RBushNode } from '@/types/spatial'

// Loaded region metadata for LRU eviction
export interface LoadedRegion {
  bounds: Bounds
  markerIds: Set<string> // Marker IDs in this region
  loadedAt: number
  lastAccessedAt: number
  accessCount: number
}

// Marker store state
export interface MarkerState {
  // Spatial index (minimal - coordinates + ID only)
  tree: RBush<RBushNode>

  // Data storage (single source of truth)
  markerData: Map<string, Marker>

  // Visible marker IDs (computed from viewport query)
  visibleMarkerIds: string[]
  currentBounds: Bounds | null

  // Region tracking
  loadedRegions: LoadedRegion[]

  // Prefetching state
  lastViewportCenter: { lat: number; lng: number } | null
  panDirection: { lat: number; lng: number } | null

  // Viewport restore state
  previousMarkerId: string | null
  previousViewport: { center: { lat: number; lng: number }; zoom: number } | null
}

// Marker store actions
export interface MarkerActions {
  // Marker CRUD operations
  setMarkers: (markers: Marker[]) => void
  addMarker: (marker: Marker) => Promise<void>
  updateMarker: (marker: Marker) => Promise<void>
  deleteMarker: (id: string) => Promise<void>
  updateMarkersBatch: (updates: Marker[]) => void
  addMarkersBatch: (markers: Marker[]) => void // Append markers (for region loading)

  // Viewport management
  updateViewport: (bounds: Bounds) => void

  // Region tracking
  isRegionLoaded: (bounds: Bounds) => boolean
  markRegionAsLoaded: (bounds: Bounds, markerIds: string[]) => void
  updateRegionAccess: (bounds: Bounds) => void
  evictOldRegionsIfNeeded: () => void

  // Prefetching
  detectPanDirection: () => void

  // Viewport restore
  setPreviousMarkerId: (id: string | null) => void
  setPreviousViewport: (
    viewport: { center: { lat: number; lng: number }; zoom: number } | null
  ) => void

  // Utilities
  getMarkerById: (id: string) => Marker | undefined
  clearAll: () => void
}

export type MarkerStore = MarkerState & MarkerActions
