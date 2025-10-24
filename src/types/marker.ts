/**
 * Core marker data structure for invasive species tracking
 */
export interface Marker {
  id: string
  lat: number
  lng: number
  species: string
  createdBy: string
  createdAt: number // Unix timestamp
  notes?: string
  photoUrl?: string
}

/**
 * User authentication state
 */
export interface User {
  id: string
  email: string
  name: string
  picture?: string
}

/**
 * Geographic bounds for viewport queries
 */
export interface Bounds {
  sw: { lat: number; lng: number } // Southwest corner
  ne: { lat: number; lng: number } // Northeast corner
}

/**
 * Cached viewport data with timestamp for staleness checking
 */
export interface CachedViewport {
  bounds: Bounds
  markers: Marker[]
  timestamp: number
  key: string
}
