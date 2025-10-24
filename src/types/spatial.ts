/**
 * RBush spatial index node format
 * RBush expects minX, minY, maxX, maxY for bounding box queries
 * Contains only spatial data and ID - marker data stored separately for scalability
 */
export interface RBushNode {
  minX: number // Longitude (west)
  minY: number // Latitude (south)
  maxX: number // Longitude (east)
  maxY: number // Latitude (north)
  id: string // Reference to marker data
}

// Bounding box for spatial queries (RBush format)
export interface BBox {
  minX: number
  minY: number
  maxX: number
  maxY: number
}
